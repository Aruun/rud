// Global variables
let participants = [];
let usecases = [];
let selections = [];
let batches = [];
let activeBatch = null;
let currentRating = 0;
let selectedBatchId = null;

// DOM elements
const participantSelect = document.getElementById('participant-select');
const locationFilter = document.getElementById('location-filter');
const selectUsecaseBtn = document.getElementById('select-usecase-btn');
const selectionResult = document.getElementById('selection-result');
const historyTable = document.getElementById('history-table').getElementsByTagName('tbody')[0];
const galleryGrid = document.getElementById('gallery-grid');
const feedbackForm = document.getElementById('feedback-form');
const testimonialsContainer = document.getElementById('testimonials-list');
const batchForm = document.getElementById('batch-form');
const batchesContainer = document.getElementById('batches-container');
const historyBatchSelect = document.getElementById('history-batch-select');
const exportExcelBtn = document.getElementById('export-excel-btn');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    loadActiveBatch();
    loadBatches();
    loadParticipants();
    loadUsecases();
    loadSelections();
    loadGallery();
    loadFeedback();
    initializeRatingSystem();
    initializeBatchManagement();
    updateStats();
});

// Navigation
function initializeNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.section');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            
            // Hide all sections
            sections.forEach(section => section.classList.remove('active'));
            
            // Show target section
            const targetSection = document.getElementById(targetId);
            if (targetSection) {
                targetSection.classList.add('active');
            }
        });
    });
}

// Load active batch
async function loadActiveBatch() {
    try {
        const response = await fetch('/api/batches/active');
        activeBatch = await response.json();
        
        if (activeBatch) {
            document.getElementById('current-batch-name').textContent = activeBatch.name;
        } else {
            document.getElementById('current-batch-name').textContent = 'No active event';
        }
    } catch (error) {
        console.error('Error loading active batch:', error);
        document.getElementById('current-batch-name').textContent = 'Error loading event';
    }
}

// Load all batches
async function loadBatches() {
    try {
        const response = await fetch('/api/batches');
        batches = await response.json();
        
        updateBatchesList();
        updateHistoryBatchSelect();
    } catch (error) {
        console.error('Error loading batches:', error);
    }
}

// Load participants
async function loadParticipants() {
    try {
        console.log('Loading participants...');
        const response = await fetch('/api/participants');
        participants = await response.json();
        console.log('Participants loaded:', participants.length);
        
        if (!locationFilter || !participantSelect) {
            console.error('DOM elements not found!');
            return;
        }
        
        // Populate location filter
        const locations = [...new Set(participants.map(p => p.location))];
        console.log('Locations:', locations);
        locationFilter.innerHTML = '<option value="">All Locations</option>';
        locations.forEach(location => {
            const option = document.createElement('option');
            option.value = location;
            option.textContent = location;
            locationFilter.appendChild(option);
        });
        
        // Location filter change event
        locationFilter.addEventListener('change', function() {
            filterParticipants();
        });
        
        filterParticipants();
        
        participantSelect.addEventListener('change', function() {
            selectUsecaseBtn.disabled = !this.value;
        });
        
    } catch (error) {
        console.error('Error loading participants:', error);
    }
}

// Filter participants by location
function filterParticipants() {
    const selectedLocation = locationFilter.value;
    
    participantSelect.innerHTML = '<option value="">Choose a participant...</option>';
    
    const filteredParticipants = selectedLocation 
        ? participants.filter(p => p.location === selectedLocation)
        : participants;
    
    filteredParticipants.forEach(participant => {
        const option = document.createElement('option');
        option.value = participant.id;
        option.textContent = `${participant.name} - ${participant.designation} (${participant.location})`;
        participantSelect.appendChild(option);
    });
}

// Load usecases
async function loadUsecases() {
    try {
        const response = await fetch('/api/usecases');
        usecases = await response.json();
    } catch (error) {
        console.error('Error loading usecases:', error);
    }
}

// Load selections
async function loadSelections(batchId = null) {
    try {
        const url = batchId ? `/api/selections/${batchId}` : '/api/selections';
        const response = await fetch(url);
        selections = await response.json();
        updateHistoryTable();
        updateStats();
    } catch (error) {
        console.error('Error loading selections:', error);
    }
}

// Select usecase
selectUsecaseBtn.addEventListener('click', async function() {
    const participantId = participantSelect.value;
    if (!participantId) return;

    try {
        const response = await fetch('/api/select-usecase', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ participantId: parseInt(participantId) })
        });

        if (!response.ok) {
            const error = await response.json();
            alert(error.error);
            return;
        }

        const result = await response.json();
        displaySelectionResult(result);
        
        // Reload selections to update history
        await loadSelections();
        await loadActiveBatch();
        
        // Reset form
        participantSelect.value = '';
        selectUsecaseBtn.disabled = true;
        
    } catch (error) {
        console.error('Error selecting usecase:', error);
        alert('Error selecting usecase. Please try again.');
    }
});

// Display selection result
function displaySelectionResult(result) {
    document.getElementById('selected-participant').textContent = result.participant.name;
    document.getElementById('selected-designation').textContent = result.participant.designation;
    document.getElementById('selected-location').textContent = result.participant.location;
    document.getElementById('selected-usecase').textContent = result.usecase.title;
    document.getElementById('selected-technology').textContent = result.usecase.technology;
    document.getElementById('selected-description').textContent = result.usecase.description;
    document.getElementById('selected-time').textContent = new Date(result.selectedAt).toLocaleString();
    
    selectionResult.style.display = 'block';
    selectionResult.scrollIntoView({ behavior: 'smooth' });
}

// Update history table
function updateHistoryTable() {
    historyTable.innerHTML = '';
    
    selections.forEach(selection => {
        const row = historyTable.insertRow();
        row.innerHTML = `
            <td>${selection.participant_name}</td>
            <td>${selection.designation}</td>
            <td>${selection.location}</td>
            <td><span class="usecase-code">${selection.usecase_code || 'N/A'}</span></td>
            <td>${selection.usecase_title}</td>
            <td><span class="tech-badge">${selection.technology}</span></td>
            <td>${new Date(selection.selected_at).toLocaleString()}</td>
            <td><button class="btn btn-small btn-danger" onclick="deleteSelection(${selection.id})">Delete</button></td>
        `;
    });
}

// Update stats
function updateStats() {
    document.getElementById('total-participants').textContent = participants.length;
    document.getElementById('total-usecases').textContent = usecases.length;
    document.getElementById('completed-selections').textContent = selections.length;
}

// Gallery functionality
document.getElementById('upload-btn').addEventListener('click', function() {
    document.getElementById('gallery-upload').click();
});

document.getElementById('gallery-upload').addEventListener('change', async function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    try {
        const response = await fetch('/api/gallery/upload', {
            method: 'POST',
            body: formData
        });

        if (response.ok) {
            await loadGallery();
            e.target.value = ''; // Reset file input
        } else {
            alert('Error uploading image');
        }
    } catch (error) {
        console.error('Error uploading image:', error);
        alert('Error uploading image');
    }
});

// Load gallery
async function loadGallery() {
    try {
        const response = await fetch('/api/gallery');
        const images = await response.json();
        
        galleryGrid.innerHTML = '';
        images.forEach(image => {
            const galleryItem = document.createElement('div');
            galleryItem.className = 'gallery-item';
            galleryItem.innerHTML = `
                <img src="/uploads/${image.filename}" alt="${image.original_name}" 
                     onclick="openImageModal('/uploads/${image.filename}')">
            `;
            galleryGrid.appendChild(galleryItem);
        });
    } catch (error) {
        console.error('Error loading gallery:', error);
    }
}

// Rating system
function initializeRatingSystem() {
    const stars = document.querySelectorAll('.star');
    const ratingInput = document.getElementById('feedback-rating');
    
    stars.forEach((star, index) => {
        star.addEventListener('click', function() {
            currentRating = index + 1;
            ratingInput.value = currentRating;
            updateStarDisplay();
        });
        
        star.addEventListener('mouseover', function() {
            highlightStars(index + 1);
        });
    });
    
    document.querySelector('.rating-stars').addEventListener('mouseleave', function() {
        updateStarDisplay();
    });
}

function highlightStars(rating) {
    const stars = document.querySelectorAll('.star');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.add('active');
        } else {
            star.classList.remove('active');
        }
    });
}

function updateStarDisplay() {
    highlightStars(currentRating);
}

// Feedback form
feedbackForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = {
        participantName: document.getElementById('feedback-name').value,
        rating: parseInt(document.getElementById('feedback-rating').value),
        comment: document.getElementById('feedback-comment').value
    };
    
    if (!formData.rating) {
        alert('Please select a rating');
        return;
    }
    
    try {
        const response = await fetch('/api/feedback', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });
        
        if (response.ok) {
            alert('Feedback submitted successfully!');
            feedbackForm.reset();
            currentRating = 0;
            updateStarDisplay();
            await loadFeedback();
        } else {
            alert('Error submitting feedback');
        }
    } catch (error) {
        console.error('Error submitting feedback:', error);
        alert('Error submitting feedback');
    }
});

// Load feedback
async function loadFeedback() {
    try {
        const response = await fetch('/api/feedback');
        const feedbacks = await response.json();
        
        testimonialsContainer.innerHTML = '';
        feedbacks.forEach(feedback => {
            const testimonialItem = document.createElement('div');
            testimonialItem.className = 'testimonial-item';
            testimonialItem.innerHTML = `
                <div class="testimonial-header">
                    <span class="testimonial-name">${feedback.participant_name}</span>
                    <span class="testimonial-rating">${'⭐'.repeat(feedback.rating)}</span>
                </div>
                <p>${feedback.comment || 'No comment provided'}</p>
                <small>${new Date(feedback.submitted_at).toLocaleDateString()}</small>
            `;
            testimonialsContainer.appendChild(testimonialItem);
        });
    } catch (error) {
        console.error('Error loading feedback:', error);
    }
}

// Image modal (simple implementation)
function openImageModal(imageSrc) {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 2000;
        cursor: pointer;
    `;
    
    const img = document.createElement('img');
    img.src = imageSrc;
    img.style.cssText = `
        max-width: 90%;
        max-height: 90%;
        border-radius: 10px;
    `;
    
    modal.appendChild(img);
    document.body.appendChild(modal);
    
    modal.addEventListener('click', function() {
        document.body.removeChild(modal);
    });
}

// Batch Management Functions
function initializeBatchManagement() {
    // Batch form submission
    batchForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const location = document.getElementById('batch-location').value;
        const edition = document.getElementById('batch-edition').value;
        const startDate = document.getElementById('batch-start-date').value;
        
        const batchName = `rud-${location.toLowerCase().replace(/\s+/g, '-')}-${edition.toLowerCase().replace(/\s+/g, '-')}`;
        
        try {
            const response = await fetch('/api/batches', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: batchName,
                    location: location,
                    edition: edition,
                    startDate: startDate
                })
            });
            
            if (response.ok) {
                alert('Event created successfully!');
                batchForm.reset();
                await loadBatches();
            } else {
                const error = await response.json();
                alert('Error creating event: ' + error.error);
            }
        } catch (error) {
            console.error('Error creating batch:', error);
            alert('Error creating event');
        }
    });
    
    // History batch selector
    historyBatchSelect.addEventListener('change', async function() {
        selectedBatchId = this.value;
        exportExcelBtn.disabled = !selectedBatchId;
        
        if (selectedBatchId) {
            await loadSelections(selectedBatchId);
        } else {
            await loadSelections();
        }
    });
    
    // Export Excel button
    exportExcelBtn.addEventListener('click', function() {
        if (selectedBatchId) {
            window.open(`/api/export/${selectedBatchId}`, '_blank');
        }
    });
}

// Update batches list
function updateBatchesList() {
    batchesContainer.innerHTML = '';
    
    batches.forEach(batch => {
        const batchItem = document.createElement('div');
        batchItem.className = `batch-item ${batch.is_active ? 'active' : ''}`;
        batchItem.innerHTML = `
            <div class="batch-details">
                <h4>${batch.name}</h4>
                <p>${batch.location} • ${batch.edition} • ${new Date(batch.start_date).toLocaleDateString()}</p>
            </div>
            <div class="batch-actions">
                ${batch.is_active 
                    ? '<span class="active-badge">Active</span> <button class="btn btn-small btn-secondary" onclick="deactivateBatch(' + batch.id + ')">Disable</button>' 
                    : '<button class="btn btn-small btn-primary" onclick="activateBatch(' + batch.id + ')">Enable</button>'}
            </div>
        `;
        batchesContainer.appendChild(batchItem);
    });
}

// Update history batch selector
function updateHistoryBatchSelect() {
    historyBatchSelect.innerHTML = '<option value="">Current Event</option>';
    
    batches.forEach(batch => {
        const option = document.createElement('option');
        option.value = batch.id;
        option.textContent = batch.name;
        historyBatchSelect.appendChild(option);
    });
}

// Activate batch
async function activateBatch(batchId) {
    try {
        const response = await fetch(`/api/batches/${batchId}/activate`, {
            method: 'PUT'
        });
        
        if (response.ok) {
            await loadActiveBatch();
            await loadBatches();
            await loadParticipants();
            await loadSelections();
            await loadGallery();
            await loadFeedback();
            alert('Event enabled successfully!');
        } else {
            alert('Error enabling event');
        }
    } catch (error) {
        console.error('Error enabling batch:', error);
        alert('Error enabling event');
    }
}

// Deactivate batch
async function deactivateBatch(batchId) {
    if (!confirm('Are you sure you want to disable this batch? This will deactivate the current event.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/batches/${batchId}/deactivate`, {
            method: 'PUT'
        });
        
        if (response.ok) {
            await loadActiveBatch();
            await loadBatches();
            await loadParticipants();
            await loadSelections();
            alert('Event disabled successfully!');
        } else {
            alert('Error disabling event');
        }
    } catch (error) {
        console.error('Error disabling batch:', error);
        alert('Error disabling event');
    }
}

// Delete selection function
async function deleteSelection(selectionId) {
    if (!confirm('Are you sure you want to delete this selection?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/selections/${selectionId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            await loadSelections(selectedBatchId);
            await updateStats();
            alert('Selection deleted successfully!');
        } else {
            const error = await response.json();
            alert('Error deleting selection: ' + error.error);
        }
    } catch (error) {
        console.error('Error deleting selection:', error);
        alert('Error deleting selection');
    }
}

// Add CSS for tech badges and new elements
const style = document.createElement('style');
style.textContent = `
    .tech-badge {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 0.25rem 0.5rem;
        border-radius: 15px;
        font-size: 0.875rem;
        font-weight: 500;
    }
    
    .active-badge {
        background: #28a745;
        color: white;
        padding: 0.5rem 1rem;
        border-radius: 15px;
        font-size: 0.875rem;
        font-weight: 500;
    }
    
    .usecase-code {
        background: #f8f9fa;
        color: #495057;
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        font-family: 'Courier New', monospace;
        font-size: 0.875rem;
        font-weight: 600;
        border: 1px solid #dee2e6;
    }
    
    .btn-danger {
        background: #dc3545;
        color: white;
        border: none;
        padding: 0.375rem 0.75rem;
        border-radius: 4px;
        cursor: pointer;
        font-size: 0.875rem;
    }
    
    .btn-danger:hover {
        background: #c82333;
    }
    
    .btn-small {
        padding: 0.25rem 0.5rem;
        font-size: 0.75rem;
    }
`;
document.head.appendChild(style);