# Rapid Upskilling Days Website

A comprehensive web application for managing cross-collaboration events among data team members, featuring lottery-based use case selection, gallery management, and feedback collection.

## Features

### 🎯 Core Functionality
- **Participant Management**: Pre-loaded with 16 team members from Coimbatore
- **Lottery-based Selection**: Random use case assignment to participants
- **Real-time Tracking**: Live updates of selections with timestamps
- **History Management**: Complete audit trail of all selections

### 🖼️ Gallery System
- **Image Upload**: Easy drag-and-drop or click-to-upload functionality
- **Responsive Grid**: Auto-adjusting gallery layout
- **Modal View**: Click to view images in full size

### 💬 Feedback & Testimonials
- **Star Rating System**: Interactive 5-star rating
- **Comment Collection**: Detailed feedback from participants
- **Public Display**: Showcase testimonials for future batches

### 📊 Analytics Dashboard
- **Live Statistics**: Real-time participant, use case, and completion counts
- **Progress Tracking**: Visual indicators of event progress

## Technology Stack

- **Backend**: Node.js with Express.js
- **Database**: SQLite (lightweight, file-based)
- **Frontend**: Vanilla HTML5, CSS3, JavaScript
- **File Upload**: Multer middleware
- **Styling**: Modern CSS with gradients and animations

## Use Cases Included

### Snowflake
- Real-time Data Pipeline with Snowflake
- Data Lakehouse Architecture

### Microsoft Fabric
- Advanced Analytics with Fabric
- Data Factory Pipeline Optimization

### AWS
- Serverless Data Processing
- Data Lake Analytics with AWS

### dbt
- dbt Data Transformation
- dbt Testing and Documentation

### Mixed Technologies
- Multi-cloud Data Integration
- Data Quality Framework

## Installation & Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Server**
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

3. **Access the Application**
   Open your browser and navigate to: `http://localhost:3000`

## Database Schema

### Tables
- **participants**: Store participant information
- **usecases**: Available use cases with technology tags
- **selections**: Track lottery selections with timestamps
- **gallery**: Manage uploaded event images
- **feedback**: Collect ratings and testimonials

## API Endpoints

### Participants
- `GET /api/participants` - Get all participants
- `POST /api/select-usecase` - Select random use case for participant

### Use Cases
- `GET /api/usecases` - Get available use cases
- `GET /api/selections` - Get selection history

### Gallery
- `POST /api/gallery/upload` - Upload image
- `GET /api/gallery` - Get all gallery images

### Feedback
- `POST /api/feedback` - Submit feedback
- `GET /api/feedback` - Get all feedback

## Scalability Features

### Multi-Batch Support
- **Batch ID System**: Each event can have its own batch identifier
- **Historical Data**: Maintain complete history across multiple events
- **Isolated Selections**: Use cases reset for each new batch

### Data Management
- **SQLite Database**: Lightweight, serverless database
- **File-based Storage**: Easy backup and migration
- **Structured Schema**: Normalized database design

## Usage Instructions

### For Event Organizers

1. **Start Event**: Launch the application
2. **Participant Selection**: Choose participant from dropdown
3. **Lottery Draw**: Click "Select Random Use Case" button
4. **Track Progress**: Monitor selections in real-time
5. **Manage Gallery**: Upload event photos
6. **Collect Feedback**: Review testimonials

### For Participants

1. **Wait for Selection**: Organizer will select your name
2. **Receive Use Case**: View your randomly assigned use case
3. **Work on Project**: Implement the assigned use case
4. **Submit Feedback**: Rate your experience and provide comments

## File Structure

```
rud_website/
├── server.js              # Main server file
├── package.json           # Dependencies and scripts
├── rud_database.db        # SQLite database (auto-created)
├── public/                # Frontend files
│   ├── index.html         # Main HTML file
│   ├── styles.css         # CSS styles
│   └── script.js          # JavaScript functionality
├── uploads/               # Gallery images (auto-created)
└── README.md             # This file
```

## Customization

### Adding New Participants
Edit the participants array in `server.js` and restart the server.

### Adding New Use Cases
Edit the usecases array in `server.js` and restart the server.

### Styling Changes
Modify `public/styles.css` for visual customizations.

### New Features
Extend the API endpoints in `server.js` and add corresponding frontend functionality in `public/script.js`.

## Security Considerations

- File upload validation for images only
- SQL injection prevention with parameterized queries
- Input sanitization on all forms
- CORS enabled for cross-origin requests

## Future Enhancements

- User authentication system
- Advanced analytics and reporting
- Email notifications for selections
- Integration with external calendar systems
- Mobile app development
- Real-time notifications with WebSockets

## Support

For technical support or feature requests, please contact the development team.

---

**Happy Upskilling! 🚀**