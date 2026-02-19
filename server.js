const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const fs = require('fs');
const XLSX = require('xlsx');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}

// Database setup
const db = new sqlite3.Database('rud_database.db');

// Initialize database tables
db.serialize(() => {
    // Batches table for event management
    db.run(`CREATE TABLE IF NOT EXISTS batches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        location TEXT NOT NULL,
        edition TEXT NOT NULL,
        start_date DATE,
        end_date DATE,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Participants table
    db.run(`CREATE TABLE IF NOT EXISTS participants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        designation TEXT NOT NULL,
        location TEXT NOT NULL,
        email TEXT,
        batch_id INTEGER DEFAULT 1,
        FOREIGN KEY (batch_id) REFERENCES batches (id)
    )`);

    // Add email column if it doesn't exist
    db.run(`ALTER TABLE participants ADD COLUMN email TEXT`, (err) => {
        // Ignore error if column already exists
    });

    // Usecases table
    db.run(`CREATE TABLE IF NOT EXISTS usecases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usecase_code TEXT UNIQUE,
        title TEXT NOT NULL,
        technology TEXT NOT NULL,
        description TEXT,
        steps TEXT,
        reference_links TEXT,
        is_active BOOLEAN DEFAULT 1
    )`);

    // Add new columns if they don't exist
    db.run(`ALTER TABLE usecases ADD COLUMN usecase_code TEXT`, (err) => {});
    db.run(`ALTER TABLE usecases ADD COLUMN steps TEXT`, (err) => {});
    db.run(`ALTER TABLE usecases ADD COLUMN reference_links TEXT`, (err) => {});

    // Selections table
    db.run(`CREATE TABLE IF NOT EXISTS selections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        participant_id INTEGER,
        usecase_id INTEGER,
        selected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        batch_id INTEGER DEFAULT 1,
        FOREIGN KEY (participant_id) REFERENCES participants (id),
        FOREIGN KEY (usecase_id) REFERENCES usecases (id),
        FOREIGN KEY (batch_id) REFERENCES batches (id)
    )`);

    // Gallery table
    db.run(`CREATE TABLE IF NOT EXISTS gallery (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT NOT NULL,
        original_name TEXT NOT NULL,
        uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        batch_id INTEGER DEFAULT 1,
        FOREIGN KEY (batch_id) REFERENCES batches (id)
    )`);

    // Feedback table
    db.run(`CREATE TABLE IF NOT EXISTS feedback (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        participant_name TEXT NOT NULL,
        rating INTEGER NOT NULL,
        comment TEXT,
        submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        batch_id INTEGER DEFAULT 1,
        FOREIGN KEY (batch_id) REFERENCES batches (id)
    )`);

    // Insert default batch
    db.run(`INSERT OR IGNORE INTO batches (name, location, edition, start_date, is_active) 
            SELECT 'rud-coimbatore-1st-edition', 'Coimbatore', '1st Edition', date('now'), 1 
            WHERE NOT EXISTS (SELECT 1 FROM batches WHERE name = 'rud-coimbatore-1st-edition')`);

    // Insert initial participants with emails
    const participants = [
        ['Lingeshwaran R', 'Lead', 'Chennai', 'lingeshwaranr@presidio.com'],
        ['Yashwanth Kumar C', 'Senior', 'Chennai', 'cyashwanthkumar@presidio.com'],
        ['Dhivya S', 'Senior', 'Chennai', 'dhivyas@presidio.com'],
        ['Aliasgar K C', 'Senior', 'Chennai', 'achallawala@presidio.com'],
        ['Anush Kailash', 'Senior', 'Chennai', 'anushkailashp@presidio.com'],
        ['Ashwin Dev P', 'Engineer', 'Chennai', 'ashwindevp@presidio.com'],
        ['Murali Kannan RB', 'Senior', 'Chennai', 'mrb@presidio.com'],
        ['Manikandan CK', 'Associate Architect', 'Chennai', 'manikandanck@presidio.com'],
        ['Balaji V', 'Senior', 'Chennai', 'balajiv@presidio.com'],
        ['Balakumar KS', 'Senior', 'Chennai', 'bks@presidio.com'],
        ['Balaji BP', 'Engineer', 'Chennai', 'bbp@presidio.com'],
        ['Narasimman R', 'Engineer', 'Chennai', 'nrajendran@presidio.com'],
        ['Rajagopal M', 'Associate Architect', 'Chennai', 'rajagopalm@presidio.com'],
        ['Senadhian G', 'Engineer', 'Chennai', 'senadhiang@presidio.com'],
        ['Senthamil Chezhian E', 'Engineer', 'Chennai', 'schezhiane@presidio.com'],
        ['Ponshriharini V', 'Engineer', 'Chennai', 'ponshrihariniv@presidio.com'],
        ['Anup Kumar M', 'Engineer', 'Chennai', 'amridha@presidio.com'],
        ['Aman Agrawal', 'Engineer', 'Chennai', 'amanagrawal@presidio.com'],
        ['Utpal Tripathi', 'Engineer', 'Chennai', 'utripathi@presidio.com'],
        ['Kanishkaran M', 'Associate Engineer', 'Chennai', 'kanishkaranm@presidio.com'],
        ['Srikanth M', 'Associate Engineer', 'Chennai', 'srikanthm@presidio.com'],
        ['Kaviraj A', 'Associate Engineer', 'Chennai', 'kaviraja@presidio.com'],
        ['Santhosh Kannan SP', 'Associate Engineer', 'Chennai', 'santhoshkannansp@presidio.com'],
        ['Nithish Udhayakumar', 'Associate Engineer', 'Chennai', 'nithishu@presidio.com'],
        ['Rohith Mohan Dhas', 'Associate Engineer', 'Chennai', 'rohithm@presidio.com'],
        ['Karunya Ramaraju Venkat', 'Associate Engineer', 'Chennai', 'krv@presidio.com'],
        ['Gowtham Sivasubramaniam', 'Associate Engineer', 'Chennai', 'gowthams@presidio.com'],
        ['Mohamed Asiq S', 'Senior', 'Chennai', 'mohamedasiqs@presidio.com'],
        ['Rajiv Srivatsan Venkatakrishnan', 'Associate Engineer', 'Chennai', 'rvenkatakrishnan@presidio.com'],
        ['Sandhya A', 'Associate Engineer', 'Chennai', 'sandhyaa@presidio.com'],
        ['Naveen Chandar B', 'Lead', 'Chennai', 'nb@presidio.com'],
        ['Rosario', 'Lead', 'Coimbatore', 'prasanthrosario@presidio.com'],
        ['Fareed Ahamed', 'Senior', 'Coimbatore', 'fahamed@presidio.com'],
        ['Ajay Santhosh', 'Associate Architect', 'Coimbatore', 'ajaysanthoshns@presidio.com'],
        ['AswathiRaj KA', 'Senior', 'Coimbatore', 'aswathirajka@presidio.com'],
        ['Gowtham R', 'Lead', 'Coimbatore', 'gouthamr@presidio.com'],
        ['Koushik D', 'Senior', 'Coimbatore', 'koushik.d@presidio.com'],
        ['Naveen Periyasamy', 'Senior', 'Coimbatore', 'nperiyasamy@presidio.com'],
        ['Shanmugapriya', 'Engineer', 'Coimbatore', 'shanmugapriyam@presidio.com'],
        ['Sanjay Bala', 'Lead', 'Coimbatore', 'sbalasubramanian@presidio.com'],
        ['Vishali S', 'Lead', 'Coimbatore', 'vishalis@presidio.com'],
        ['Subashree B', 'Engineer', 'Coimbatore', 'subashreeb@presidio.com'],
        ['GiriDhara Prasath G', 'Engineer', 'Coimbatore', 'giridharaprasathg@presidio.com'],
        ['Sai Purushoth G', 'Engineer', 'Coimbatore', 'saipurushothg@presidio.com'],
        ['Ajay R', 'Engineer', 'Coimbatore', 'ajayr@presidio.com'],
        ['Yaswanth R', 'Engineer', 'Coimbatore', 'yaswanthm@presidio.com'],
        ['Haridharan K', 'Engineer', 'Coimbatore', 'haridharanka@presidio.com'],
        ['Senapathi T', 'Lead', 'Coimbatore', 'senapathi.t@presidio.com'],
        ['Naveena S', 'Engineer', 'Coimbatore', 'ns@presidio.com'],
        ['Naveen Kumar I', 'Senior', 'Coimbatore', 'ni@presidio.com'],
        ['Preethy R', 'Lead', 'Bangalore', 'prodriguez@presidio.com'],
        ['Mooli Pranay Teja', 'Engineer', 'Bangalore', 'moolipranayreddy@presidio.com'],
        ['Aravind Subramanian', 'Engineer', 'Bangalore', 'aravindsubramanian@presidio.com'],
        ['Shivani Singh', 'Lead', 'Bangalore', 'shsingh@presidio.com'],
        ['Sandeep Kumar', 'Architect', 'Bangalore', 'sandeepkumar@presidio.com'],
        ['Siva Nagi Reddy', 'Lead', 'Hyderabad', 'smunagala@presidio.com'],
        ['Arun Kumar Nagaraj','Lead','Coimbatore','arunkumar.nagaraj@presidio.com']
    ];

    participants.forEach(participant => {
        db.run(`INSERT OR IGNORE INTO participants (name, designation, location, email, batch_id) 
                SELECT ?, ?, ?, ?, 1 WHERE NOT EXISTS (SELECT 1 FROM participants WHERE name = ? AND batch_id = 1)`,
                [...participant, participant[0]]);
        
        // Update existing participants with email addresses (force update all)
        db.run(`UPDATE participants SET email = ? WHERE name = ? AND batch_id = 1`,
                [participant[3], participant[0]]);
    });

    // Truncate and insert new usecases
    db.run('DELETE FROM usecases');
    
    const usecases = [
        ['AWS-01', 'AWS Glue – Job Bookmarks', 'AWS', 'Load incremental data using AWS Glue Job Bookmarks', '1. Take any sample data from Kaggle/other sources and load into S3\n2. Enable bookmark state to track progress\n3. Utilize AWS Glue\'s dynamic frame for data processing\n4. Set transformation context (transformation_ctx) to manage transformations\n5. Set temporary path\n6. Ensure the job have job.commit() to finalize the processing', 'https://medium.com/@aruun1995/steps-to-enable-job-bookmark-in-aws-glue-ffc077cadb4d'],
        ['AWS-02', 'AWS Glue – Data Quality', 'AWS', 'Apply data quality on the ETL/at rest in AWS Glue', '1. Define ruleset\n2. Evaluate the dataset against the list of rules(ruleset)\n3. Understand the results', 'https://medium.com/@aruun1995/aws-glue-data-quality-e0a460ce321b'],
        ['AWS-03', 'AWS Glue – Delta lake', 'AWS', 'Delta Lake on AWS Glue', '1. Enable delta lake on aws glue\n2. Download the required jar\n3. Perform delta operations on the data.', 'https://medium.com/@aruun1995/delta-lake-on-aws-glue-c6a32ee99050'],
        ['AWS-04', 'AWS Glue – Streaming ETL', 'AWS', 'Perform streaming ETL using Glue', '1. Connect Kinesis or Kafka(MSK) as a source\n2. Choose job type as spark streaming\n3. Process the batches coming from Kinesis streams or Kafka\n4. Write it back to s3.', 'https://www.youtube.com/watch?v=L4YyHbBDfA0'],
        ['AWS-05', 'AWS Glue – Spark vs Ray', 'AWS', 'Compare and contrast Apache Spark vs Apache Ray in AWS Glue for the metrics', '1. Set Up the Environment\n2. Load Data\n3. Data Processing Tasks\n4. Execution & Performance Comparison\n5. Visualization & Insights', 'https://docs.aws.amazon.com/glue/latest/dg/edit-script-ray-intro-tutorial.html'],
        ['AWS-06', 'AWS Glue – Running Modularized code', 'AWS', 'Running modularised code in AWS Glue', 'When it comes to AWS Glue jobs, they allow us to point our job to only one single file during creation of jobs. Due to this, many people assume that they won\'t be able to import their common utilities or shared folders and they end up dumping all their code inside a single main job file.', 'https://medium.com/@bv_subhash/sharing-re-usable-code-across-multiple-aws-glue-jobs-290e7e8b3025'],
        ['AWS-07', 'AWS Glue – S3 Table Buckets', 'AWS', 'Integrate S3 table buckets with AWS Glue', '1. Take any sample data from Kaggle/other sources\n2. Create table buckets in S3 console(Make sure to copy the ARN of bucket)\n3. Navigate to AWS glue, create a spark runtime job.\n4. Download required dependency\n5. Add the dependent jar under Dependent JAR path\n6. Push the data into S3 table buckets via AWS Glue.', 'https://medium.com/@aruun1995/from-storage-to-strategy-integrating-s3-tables-with-aws-glue-for-business-success-ec49efb1d749'],
        ['AWS-08', 'Amazon S3 Vectors + Bedrock', 'AWS', 'Amazon S3 Vectors + Bedrock lets you store and query embeddings directly in Amazon S3 and combine them with foundation models from Bedrock to build scalable RAG-powered applications.', '• Prepare Your Data\n• Generate Embeddings\n• Store Embeddings in Amazon S3 Vectors\n• Set Up Retrieval Queries\n• Combine with Bedrock Foundation Models (RAG)\n• (Optional) Add Orchestration Layer\n• Integrate into Your Application\n• Secure & Optimize', 'https://www.youtube.com/watch?v=ac2PEqm5NBI'],
        ['AWS-09', 'Stream to the Lakehouse: Build a Real-Time Iceberg Data Lake with MSK Connect', 'AWS', 'Build a real-time data lake by streaming CDC events through Amazon MSK Connect into Apache Iceberg tables on Amazon S3. Then query fresh, continuously updating tables in Amazon Athena—no batch pipelines required.', '1. Spin up a sample database (RDS MySQL) Create a small RDS MySQL instance (dummy data is enough).\\n2. Create an MSK cluster + MSK Connect Set up Amazon MSK and MSK Connect to run Kafka connectors.\\n3. Install the required connector plugins Add Debezium (MySQL CDC source) and Iceberg Kafka Connect (sink) as MSK Connect plugins.\\n4. CDC Source (Debezium) + Validate Create the Debezium source connector to capture changes from RDS into Kafka topics, then validate by checking that topics/messages are being produced.\\n5. Iceberg Sink + Validate (Athena) Create the Iceberg sink connector to write those topics into Iceberg tables on S3, then validate by running Athena queries (row count + sample rows). Athena shows the latest data.\\n6. Test real-time updates + Validate (Athena) Insert/update/delete a few rows in RDS and validate again in Athena—queries should reflect the changes.\\n7. Explore BI questions (Athena) Ask simple BI questions (latest orders, daily totals, top customers) and validate by running Athena queries on the Iceberg tables.', 'https://aws.amazon.com/blogs/big-data/use-amazon-msk-connect-and-iceberg-kafka-connect-to-build-a-real-time-data-lake/'],
        ['AWS-10', 'Build a Medallion Data Lake with Prompts: Amazon Q + Data Processing MCP', 'AWS', 'Set up the AWS Data Processing MCP Server with Amazon Q (Kiro CLI), then use simple prompts to create and explore a Bronze → Silver → Gold data flow—using AWS services to prepare the data and run queries, with results shown directly in the prompt response.', '1. Install Amazon Q Developer CLI (Kiro CLI).\\n2. Configure the AWS Data Processing MCP Server in the CLI (one-time) – refer the attached blog\\n3. Upload a small raw CSV (any dummy dataset).\\n4. Bronze (Glue) + Validate (Athena via Q):\\nPrompt Q to catalog the raw CSV using Glue (crawler/catalog), then ask Q to run an Athena validation query (row count + sample rows). Q returns the query output.\\n5. Silver (Glue) + Validate (Athena via Q):\\nPrompt Q to create/run a simple Glue transformation for Silver, then ask Q to run Athena queries to validate (row count + sample rows). Q returns the output.\\n6. Gold (Athena) + Validate (Athena via Q):\\nPrompt Q to create a Gold table/view (aggregates) using Athena, then ask Q to run an Athena query to validate results (top rows / totals). Q returns the output.\\n7. BI questions (Athena via Q):\\nAsk BI questions in English and explicitly say: \"run Athena queries and show results.\" Q executes and summarizes.', 'https://aws.amazon.com/blogs/big-data/accelerating-development-with-the-aws-data-processing-mcp-server-and-agent/'],
        ['DBT-SF-1', 'Modern Data Stack - Complete Food Truck Analytics Platform using Native DBT Projects and Medallion Architecture', 'DBT', 'Build a comprehensive food truck analytics platform implementing medallion architecture (Bronze/Silver/Gold) using Snowflake\'s native DBT Projects feature', '• Set up GitHub account with Personal Access Token\n• Create Snowflake service user (DBT_USER)\n• Initialize native DBT Workspace from Git repository\n• Implement Bronze layer data ingestion\n• Configure DBT project with medallion architecture\n• Build Silver layer transformations\n• Develop Gold layer dimensional models\n• Deploy DBT project as native Snowflake object\n• Set up comprehensive task orchestration\n• Implement monitoring, quality assurance, and logging', 'https://medium.com/@vikneshwararb_99226/modern-data-stack-in-action-practical-guide-to-build-data-pipelines-with-dbt-projects-feature-on-592e5eb135c9\n\nhttps://quickstarts.snowflake.com/guide/dbt-projects-on-snowflake/index.html'],
        ['DBT-SF-2', 'DBT Cloud - Core Transformations and Testing Framework', 'DBT', 'Build foundational DBT skills with comprehensive data transformation pipeline using Snowflake sample TPCH data', '1. Set up Snowflake trial account and DBT Cloud environment\n2. Configure DBT project structure\n3. Create source definitions for TPCH sample data\n4. Build staging models with column renaming\n5. Implement intermediate models with business logic\n6. Create fact table (fct_orders)\n7. Add comprehensive testing framework\n8. Generate and review DBT documentation\n9. Deploy to production environment\n10. Create dashboard in Snowsight', 'https://quickstarts.snowflake.com/guide/accelerating_data_teams_with_snowflake_and_dbt_cloud_hands_on_lab/index.html\n\nhttps://docs.getdbt.com/docs/get-started/getting-started-dbt-core'],
        ['DBT-SF-3', 'DBT - Data Mesh Implementation with Cross-Project Dependencies using DBT cloud', 'DBT', 'Build scalable data mesh architecture with multiple teams using DBT Cloud platform for data product development', '1. Set up multi-project DBT environment\n2. Configure least-privileged access\n3. Build foundational project with core business entities\n4. Implement data governance\n5. Create model contracts\n6. Configure cross-project grants\n7. Set up public model access\n8. Build domain-specific project (Finance)\n9. Implement comprehensive testing\n10. Deploy both projects to production\n11. Use DBT Catalog for data discovery\n12. Monitor data lineage', 'https://quickstarts.snowflake.com/guide/data-products-data-mesh-dbt-cloud/index.html\n\nhttps://docs.getdbt.com/docs/collaborate/data-mesh'],
        ['DBT-SF-4', 'Complete Data Pipeline Orchestration with dbt, Cosmos + Airflow, and Snowpark Analytics', 'DBT', 'Build sophisticated data engineering pipelines using Apache Airflow to orchestrate dbt transformations on Snowflake', '1. Set up development environment\n2. Create Snowflake database and source tables\n3. Initialize dbt project\n4. Build dbt transformation models\n5. Configure Apache Airflow with Cosmos integration\n6. Create advanced DAG\n7. Implement Snowpark virtual environment\n8. Deploy and monitor pipeline\n9. Build interactive Streamlit dashboard\n10. Implement production features', 'https://quickstarts.snowflake.com/guide/data_engineering_with_apache_airflow/index.html\n\nhttps://astronomer.github.io/astronomer-cosmos/index.html'],
        ['DBT-SF-5', 'Data Engineering - Advanced Pipeline Deployment with Snowflake and DBT Labs Integration', 'DBT', 'Build production-grade data engineering pipelines with advanced deployment strategies using Snowflake Notebooks, Git integration, Dynamic Tables', '1. Set up development environment with GitHub\n2. Import Snowflake Notebook\n3. Access and explore Snowflake Marketplace datasets\n4. Execute environment deployment scripts\n5. Initialize and run dbt project\n6. Implement advanced materialization strategies\n7. Configure incremental refresh modes\n8. Deploy production environment\n9. Set up automated CI/CD pipeline\n10. Implement comprehensive monitoring', 'https://quickstarts.snowflake.com/guide/data_engineering_deploying_pipelines_with_snowflake_and_dbt_labs/index.html'],
        ['DBT-SF-6', 'DBT Python Models - Snowpark Integration for Complex Transformations', 'DBT', 'Leverage Python capabilities within DBT for transformations that cannot be expressed in SQL', '1. Set up local development environment\n2. Initialize DBT project with Snowflake connection\n3. Create foundational SQL-based staging models\n4. Build first Python model using Snowpark DataFrame API\n5. Implement User-Defined Functions (UDFs)\n6. Create complex Python models\n7. Combine SQL and Python models\n8. Configure materialization strategies\n9. Debug Python models\n10. Test and document Python models\n11. Deploy Python-based pipeline', 'https://quickstarts.snowflake.com/guide/data_engineering_with_snowpark_python_and_dbt/index.html\n\nhttps://docs.getdbt.com/docs/build/python-models'],
        ['FBR-01', 'Microsoft Fabric – CSV Data Ingestion and Transformation', 'Fabric', 'Build an ingestion pipeline to bring raw CSV data into Fabric Lakehouse, transform using Medallion Architecture (Bronze → Silver → Gold)', '1. Ingest raw CSV files into the Bronze Lakehouse\n2. Apply transformations in Silver Layer\n3. Standardize dates\n4. Remove duplicates\n5. Normalize text values\n6. Create aggregated tables in Gold Layer\n7. Validate transformations using SQL', 'https://learn.microsoft.com/en-us/fabric/onelake/onelake-medallion-lakehouse-architecture\n\nhttps://www.youtube.com/watch?v=1PGE9bWqY2g'],
        ['FBR-02', 'Microsoft Fabric – JSON / Semi-Structured Data Processing', 'Fabric', 'Ingest IoT sensor JSON data into Fabric, flatten and transform it for analytics', '1. Load raw JSON sensor files into Bronze Lakehouse\n2. Use a Fabric Notebook to parse JSON\n3. Clean and standardize the schema into Silver Layer\n4. Aggregate rolling 1-hour averages\n5. Expose cleaned data to Warehouse', 'https://medium.com/@data_engineering_0216/flatten-json-data-file-to-pyspark-dataframe-using-python-a96e7c3816c3\n\nhttps://www.youtube.com/watch?v=1PGE9bWqY2g'],
        ['FBR-03', 'Microsoft Fabric – Incremental Data Load with Change Data Capture', 'Fabric', 'Implement incremental data ingestion from a source system using Delta Lake capabilities', '1. Simulate a customer_transactions.csv feed\n2. Ingest daily data into Bronze Layer\n3. Use MERGE (Delta Lake) in Fabric Notebook\n4. Maintain slowly changing dimensions (SCD Type 2)\n5. Publish Gold tables for analytics', 'https://docs.databricks.com/aws/en/dlt/what-is-change-data-capture\n\nhttps://docs.databricks.com/aws/en/delta/delta-change-data-feed'],
        ['FBR-04', 'Microsoft Fabric – Multi-Source Data Integration', 'Fabric', 'Integrate multiple sources (CSV + API + Parquet) into Fabric using Medallion architecture', '1. Ingest CSV files (sales), Parquet files (inventory), and API data (exchange rates) into Bronze Lakehouse\n2. Transform into clean tables in Silver Layer (apply joins, deduplication, normalization)\n3. Build unified Gold tables: Fact_Sales with currency-adjusted revenue\n4. Schedule refresh using Fabric Pipelines', 'https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/\n\nhttps://learn.microsoft.com/en-us/fabric/onelake/onelake-medallion-lakehouse-architecture'],
        ['FBR-05', 'Microsoft Fabric – Data Quality and Validation Framework', 'Fabric', 'Implement a basic data quality check pipeline in Fabric during ingestion', '1. Ingest employee_data.csv into Bronze Lakehouse\n2. Build a Notebook to run validation checks:\n3. Null checks\n4. Data type mismatches\n5. Referential integrity (e.g., DeptID must exist in Department table)\n6. Store clean data in Silver Layer and rejected records in a "quarantine" table\n7. Build a Gold table with only validated records', 'Use GPT or any AI, for working on pyspark for building the framework\n\nhttps://learn.microsoft.com/en-us/fabric/data-engineering/'],
        ['FBR-06', 'Microsoft Fabric – Dimensional Modelling for Retail Sales', 'Fabric', 'Build a star schema for retail sales and visualize with Power BI', '1. Create dimension tables: Dim_Product, Dim_Customer, Dim_Region\n2. Create Fact_Sales with keys referencing dimensions\n3. Define relationships in Lakehouse/Warehouse\n4. Connect to Power BI and build a dashboard:\n5. Sales by region and product\n6. Top 5 customers\n7. KPI cards (Revenue, Profit Margin)', 'https://learn.microsoft.com/en-us/fabric/data-engineering/\n\nhttps://www.youtube.com/watch?v=MikekdopYhE&list=PLv2BtOtLblH13vCbf99BptWWk-EWx7QQG'],
        ['FBR-07', 'Microsoft Fabric – HR Analytics Dimensional Model', 'Fabric', 'Create an HR star schema and visualize attrition metrics in Power BI', '1. Build dimension tables: Dim_Employee, Dim_Department, Dim_Time\n2. Create Fact_Attrition table (attrition flag, hire/exit dates, salary)\n3. Establish relationships between fact and dimensions\n4. Publish model to Power BI:\n• Attrition % by department\n• Avg tenure by role\n• Salary vs attrition trend', 'https://learn.microsoft.com/en-us/fabric/data-engineering/\n\nhttps://www.youtube.com/watch?v=MikekdopYhE&list=PLv2BtOtLblH13vCbf99BptWWk-EWx7QQG'],
        ['DBR-1', 'Databricks – GenAI', 'Databricks', 'Building Generative AI Applications Using MosaicML in Databricks', 'Step 1: Load a Pretrained LLM\nStep 2: Generate Text Responses\nStep 3: Fine-Tune the Model on Custom Data\nStep 4: Deploy the Model as an API\nStep 5: Build a Chatbot Interface (Optional)', 'https://www.youtube.com/watch?v=wpspmliug2E\n\nhttps://the-ml-engineer-guy.medium.com/databricks-mosaic-ai-genai-rag-application-on-databricks-b2fb1176fb8f'],
        ['DBR-2', 'Databricks – RBAC on unity catalog', 'Databricks', 'Implementing Role-Based Access Control (RBAC) with Unity Catalog in databricks', 'Step 1: Create a Catalog and Schema\nStep 2: Create a Table and Insert Sample Data\nStep 3: Grant Access to Specific User Groups\nStep 4: Restrict Access for Unauthorized Users\nStep 5: Verify Role-Based Access', 'https://www.youtube.com/watch?v=yc5BHW149hs&list=PLY-V_O-O7h4fwcHcXgkR_zTLvddvE_GfC'],
        ['DBR-3', 'Data Governance on Databricks', 'Databricks', 'Data Governance and Quality enforcement in databricks', '1. Set Up a Delta Table and Ingest Initial Data\n2. Modify the Schema and Enable Schema Evolution\n3. Perform Updates and Maintain Data Versions\n4. Implement Time Travel for Auditing\n5. Automate Data Governance with Retention Policies', 'https://delta.io/blog/2023-02-01-delta-lake-time-travel/\n\nhttps://docs.databricks.com/aws/en/delta/history'],
        ['DBR-4', 'Data validation on Databricks', 'Databricks', 'Metadata Driven Data Validation Framework in databricks', '1. Rule-Based Validation: Users can define custom validation rules\n2. Automated Processing: The framework applies validation rules dynamically\n3. Data Classification: it should segregate good and bad rows\n4. Auditability: It should store validation comments\n5. Scalability: it should support different datasets', 'It is a business logic, use AI tools to gather information to build the framework compatible to databricks'],
        ['DBR-5', 'Real time data ingestion - Databricks', 'Databricks', 'Real-Time Data Processing in Databricks Using Apache Kafka and Delta Live Tables', '1. Set up a Streaming Service in AWS\n2. Create a Databricks cluster\n3. Configure streaming in Databricks\n4. How to construct Fake streaming data into Kafka\n5. Use Delta Live Tables (DLT) Query\n6. Let\'s create Raw Databricks table\n7. Implement a Change Data Capture (CDC) Query\n8. Let\'s create a CDC table in Databricks\n9. Run queries on the Delta table\n10. Monitor the pipeline', 'https://docs.databricks.com/aws/en/jobs/\n\nhttps://docs.databricks.com/aws/en/delta/'],
        ['DBR-6', 'ETL Workflows on Databricks', 'Databricks', 'Implementing Batch ETL Workflows Using Databricks Workflows with Medallion Architecture', 'Step 1: Create the Prep Table (Bronze Layer)\nStep 2: Create the Curated Table (Silver Layer)\nStep 3: Create the Dim Table (Gold Layer)', 'https://docs.databricks.com/aws/en/jobs/\n\nhttps://docs.databricks.com/aws/en/delta/'],
        ['SFL-1', 'Snowflake – CDC Implementation', 'Snowflake', 'Real-Time Financial Insights Using Change Data Capture (CDC) with the Snowflake Connector for PostgreSQL and Dynamic Tables', '1. Create a Postgres and Snowflake environment\n2. Create a mock table with relevant data\n3. Configure Snowsight with Postgres\n4. Build a solution to perform CDC\n5. Showcase the data refresh in the target', 'https://quickstarts.snowflake.com/guide/connectors_postgres_cdc/index.html'],
        ['SFL-2', 'Snowflake – Data ingestion', 'Snowflake', 'Build various methods for Ingesting Data into Snowflake', '1. SQL Inserts from the Python Connector\n2. File Upload & Copy (Warehouse)\n3. File Upload & Copy (Snowpipe)\n4. File Upload & Copy (Serverless)\n5. From Kafka - in Snowpipe (Batch) mode\n6. From Kafka - in Snowpipe Streaming mode', 'https://quickstarts.snowflake.com/guide/a_comprehensive_guide_to_ingesting_data_into_snowflake/index.html\n\nhttps://aws.amazon.com/msk/getting-started/'],
        ['SFL-3', 'Snowflake – GraphQL data interface layer', 'Snowflake', 'Creating GraphQL API on Top of Snowflake Using Propel', 'NA', 'https://quickstarts.snowflake.com/guide/a_comprehensive_guide_creating_graphql_api_on_top_of_snowflake_using_propel/index.html'],
        ['SFL-4', 'Real time data vault - snowflake', 'Snowflake', 'Building a real-time data vault in Snowflake', 'NA', 'https://quickstarts.snowflake.com/guide/vhol_data_vault/index.html'],
        ['SFL-5', 'CI/CD on snowflake', 'Snowflake', 'Automating CI/CD for Snowflake Development Using GitLab/Azure DevOps', '1. Set Up Snowflake and Git Repository\n2. Develop Mock Database Objects\n3. Configure Git Version Control\n4. Design and Implement a CI/CD Pipeline\n5. Deploy and Verify in Higher Environments', 'https://quickstarts.snowflake.com/guide/getting_started_with_snowflake_devops/index.html'],
        ['SFL-6', 'Snowflake task Graphs', 'Snowflake', 'Getting Started with Snowflake Task Graphs', 'Design and implement a task execution graph that includes a root task, a finalizer task, and various dependent tasks', 'https://www.youtube.com/watch?v=165hXZ_o4Vk&t=1335s\n\nhttps://quickstarts.snowflake.com/guide/getting-started-with-task-graphs/index.html'],
        ['SFL-7', 'Snowflake – Snowpark ETL', 'Snowflake', 'Compare and Contrast ETL Operations Using Python via Snowpark vs. Other Python Libraries', 'Using Python via Snowpark, PySpark, and Pandas, data engineers can automate these steps efficiently', 'https://www.youtube.com/watch?v=-awSPRW9AOY&list=PLba2xJ7yxHB4yPg3pUrobdzeMxk4mP24S'],
        ['SFL-8', 'Event tables and alerts', 'Snowflake', 'Getting Started with Event Tables and Alerts', 'Handle bad data in a Snowflake data pipeline using event tables and alerts', 'https://www.youtube.com/watch?v=Ued2XNTGM7c'],
        ['SFL-9', 'Snowflake – Dynamic Data Masking', 'Snowflake', 'Implement Dynamic Data Masking (DDM) in Snowflake to control sensitive data visibility based on user roles', '1. Create a Sample Table with Sensitive Data\n2. Create Roles for Access Control\n3. Implement a Masking Policy\n4. Apply the Masking Policy to the Table\n5. Test with Different User Roles', 'Understanding Dynamic Data Masking | Snowflake Documentation\n\nUsing Dynamic Data Masking | Snowflake Documentation'],
        ['SFL-10', 'RLS – Snowflake (Row Level Security)', 'Snowflake', 'Implement Row-Level Security (RLS) in Snowflake', '1. Create a Sample Table with Sensitive Data\n2. Create Roles for Access Control\n3. Create a Mapping Table for Region to Role Mapping\n4. Implement a Row Access Policy\n5. Apply the Row Access Policy to the Table\n6. Test with Different User Roles', 'Understanding Row Access Policies | Snowflake Documentation\n\nUse Row Access Policies | Snowflake Documentation'],
        ['SFL-11', 'Snowflake – Zero-ETL Integration with AWS S3 Tables Using Iceberg', 'Snowflake', 'Enable Zero-ETL analytics by querying Apache Iceberg tables stored in AWS S3 Tables directly from Snowflake using Iceberg REST Catalog integration', '1. Create AWS S3 Tables environment and upload the Penguins dataset.\\n2. Configure Iceberg REST Catalog for AWS S3 Tables.\\n3. Create Snowflake External Volume pointing to S3 Tables.\\n4. Create Catalog Integration in Snowflake using the REST Catalog.\\n5. Create a catalog-linked database in Snowflake.\\n6. Discover and query Iceberg tables stored in S3 Tables.\\n7. Validate Zero-ETL access from Snowflake.', '• https://www.youtube.com/watch?v=iWAA7KprbpI\\n• https://gist.github.com/kameshsampath/e9c8c27097dd23378d70f63c9e978426\\n• https://github.com/dataprofessor/data/blob/master/penguins_cleaned.csv\\n• https://docs.snowflake.com/en/user-guide/tables-iceberg'],
        ['SFL-12', 'Interoperable Lakehouse with Snowflake + AWS Glue + Iceberg + Snowpark connect', 'Snowflake', 'Build an interoperable lakehouse architecture using Apache Iceberg tables on Amazon S3 that can be accessed and processed by both AWS Glue (Apache Spark) and Snowflake without data movement. Leverage Snowpark Connect for Apache Spark to run the same Spark code inside Snowflake, enabling true cross-platform analytics and code portability.', '1. Create AWS and Snowflake environments and configure required permissions.\\n2. Upload sample datasets and ETL scripts to Amazon S3.\\n3. Use AWS Glue to create and populate Apache Iceberg tables.\\n4. Configure Snowflake External Volume and Iceberg REST Catalog Integration.\\n5. Create a catalog-linked database in Snowflake to discover Glue-managed Iceberg tables.\\n6. Use Snowpark Connect for Apache Spark to run Spark code directly in Snowflake.\\n7. Validate results between AWS Glue and Snowflake.', 'https://www.snowflake.com/en/developers/guides/interoperable-lakehouse-with-aws-glue-snowflake-iceberg-tables-and-snowpark-connect-for-apache-spark/'],
        ['MS-AI-01', 'Create a multimodal analysis solution with Azure Content Understanding', 'Microsoft Azure AI', 'Use Azure Content Understanding for multimodal content analysis and information extraction.', '• Describe capabilities of Azure Content Understanding.\\n• Use Azure Content Understanding to build a content analyzer.\\n• Consume a Content Understanding analyzer by using the REST API.', 'https://learn.microsoft.com/en-us/training/modules/analyze-content-ai/'],
        ['MS-AI-02', 'Develop natural language solutions in Azure', 'Microsoft Azure AI', 'Natural language solutions use language models to interpret the semantic meaning of written or spoken language, and in some cases respond based on that meaning. You can use the Language service to build language models for your applications, and explore Microsoft Foundry to use generative models for speech.', '• Familiarity with Azure and the Azure portal.\\n• Programming experience.', 'https://learn.microsoft.com/en-us/training/paths/develop-language-solutions-azure-ai/'],
        ['MS-AI-03', 'Create question answering solutions with Azure Language', 'Microsoft Azure AI', 'The question answering capability of the Azure Language service makes it easy to build applications in which users ask questions using natural language and receive appropriate answers.', '• Understand question answering and how it compares to language understanding.\\n• Create, test, publish, and consume a knowledge base.\\n• Implement multi-turn conversation and active learning.\\n• Create a question answering bot to interact with using natural language.', 'https://learn.microsoft.com/en-us/training/modules/create-question-answer-solution-ai-language/'],
        ['MS-AI-04', 'Build a conversational language understanding model', 'Microsoft Azure AI', 'The Azure Language conversational language understanding service (CLU) enables you to train a model that apps can use to extract meaning from natural language.', '• Provision Azure resources for Azure Language resource\\n• Define intents, utterances, and entities\\n• Use patterns to differentiate similar utterances\\n• Use pre-built entity components\\n• Train, test, publish, and review an Azure Language model', 'https://learn.microsoft.com/en-us/training/modules/build-language-understanding-model/'],
        ['MS-AI-05', 'Create custom text classification solutions', 'Microsoft Azure AI', 'The Azure Language service enables processing of natural language to use in your own app. Learn how to build a custom text classification project.', '• Understand types of classification projects\\n• Build a custom text classification project\\n• Tag data, train, and deploy a model\\n• Submit classification tasks from your own app', 'https://learn.microsoft.com/en-us/training/modules/build-language-understanding-model/'],
        ['MS-AI-06', 'Translate text with Azure Translator service', 'Microsoft Azure AI', 'The Translator service enables you to create intelligent apps and services that can translate text between languages.', '• Provision a Translator resource\\n• Understand language detection, translation, and transliteration\\n• Specify translation options\\n• Define custom translations', 'https://learn.microsoft.com/en-us/training/modules/translate-text-with-translator-service/'],
        ['MS-AI-07', 'Create a knowledge mining solution with Azure AI Search', 'Microsoft Azure AI', 'Unlock the hidden insights in your data with Azure AI Search. In this module, you will learn how to implement a knowledge mining solution that extracts and enriches data, making it searchable and ready for deeper analysis.', '• Implement indexing with Azure AI Search\\n• Use AI skills to enrich data in an index\\n• Search an index to find relevant information\\n• Persist extracted information in a knowledge store', 'https://learn.microsoft.com/en-us/training/modules/ai-knowldge-mining/'],
        ['AFL-01', 'Data Quality Validation Pipeline', 'Airflow', 'Raw CSV/JSON files land in S3. Airflow loads them into Silver tables in Postgres, runs data quality checks, and only if they pass, publishes Gold aggregates.', '1) Start Airflow locally using ./start.sh. https://github.com/SaiPurushoth/airflow-quickstart\\nBronze (S3 raw landing)\\n• Assume raw files arrive in S3 (example): s3://bucket/bronze/\\n• Organize by date if possible: bronze/dt={{ ds }}/... (optional but helpful)\\n2) Discover files in S3\\n• List S3 keys under a prefix for the run window (hour/day)\\n• Filter only relevant files (like .csv)\\n3) Silver load (clean + dedupe + Postgres)\\n• For each file: Read from S3, Basic validation: header exists + rowcount > 0, Clean types / standardize columns, Load into Postgres orders_silver (upsert/merge)\\n4) DQ Gate\\nPick one method: Option A: Great Expectations - Run a small GX suite on orders_silver. Option B: SQL checks - Run SQL validations on orders_silver and return PASS/FAIL\\nMinimum checks: order_id unique, amount not null and >= 0, order_status in allowed set\\n5) Branch\\n• If DQ FAIL → notify and skip Gold\\n• If DQ PASS → continue\\n6) Gold publish\\n• Compute aggregates in Postgres: daily revenue, top customers/products\\n• Write to orders_gold_daily (table/view)\\n7) Notify (simple)\\n• Send a clear \"DQ failed\" notification (Slack/email/log)\\n• Optional: on_failure_callback for unexpected DAG failures', '• Dynamic Task Mapping (if you parallelize per S3 file). (airflow.apache.org)\\n• Astronomer Great Expectations with Airflow. (astronomer.io)\\n• Great Expectations Airflow deployment pattern. (docs.greatexpectations.io)\\n• Airflow callbacks (failure handling). (airflow.apache.org)'],
        ['AFL-02', 'File Arrival Triggered ETL Workflow', 'Airflow', 'Build an event-driven pipeline that waits for a CSV file to appear in a local directory, ingests it into Postgres, performs transformation, and archives the processed file. This simulates automated batch ingestion.', '1. Start Airflow locally using ./start.sh. https://github.com/SaiPurushoth/airflow-quickstart\\n2. Create a DAG using FileSensor to monitor a directory.\\n3. Add a PythonOperator to read the CSV file.\\n4. Transform data (clean nulls, format dates).\\n5. Load cleaned data into Postgres.\\n6. Move processed file to archive folder.\\n7. Validate successful ingestion via Airflow logs and DB query.', 'https://airflow.apache.org/docs/apache-airflow/stable/howto/operator/file.html'],
        ['AFL-03', 'Incremental Data Load with Watermark Tracking', 'Airflow', 'Create a DAG that loads only new records based on a stored timestamp watermark. Demonstrates idempotent pipeline design and production-ready incremental ingestion. You can have source file in S3 and target data in Postgres DB.', '1. Start Airflow locally using ./start.sh – https://github.com/SaiPurushoth/airflow-quickstart\\n2. Configure S3 (source) and Postgres (target) connections in Airflow.\\n3. Create metadata table in Postgres to store last_run_timestamp and create target table with primary key for idempotency.\\n4. Build DAG to extract records from S3 where updated_at > last_run_timestamp and load them into Postgres using upsert logic.\\n5. Update watermark only after successful load.\\n6. Re-run DAG to validate incremental load and no duplicate ingestion.', 'https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/tasks.html'],
        ['AFL-04', 'Dynamic Task Mapping for Parallel File Processing', 'Airflow', 'Hourly CSVs land in S3 (or local). Airflow finds the files, loads them into a Postgres staging table, then merges into a final table without duplicates.', '1) Start Airflow locally using ./start.sh. https://github.com/SaiPurushoth/airflow-quickstart\\nWait (optional)\\n• If you have a predictable \"ready\" file, use S3KeySensor to wait for it.\\n• Otherwise, skip sensor and just list files.\\n2) Discover files for this hour\\n• List .csv files from a prefix (example: landing/2026-02-16/10/)\\n• Return a list of keys/paths.\\n3) Process in parallel\\n• Use Dynamic Task Mapping to run process_file() for each file in parallel.\\nInside process_file(): Read the CSV, Validate basic things: header exists, rowcount > 0, Insert rows into Postgres staging table (append)\\n4) Merge staging → final\\n• Run one SQL task after all files are staged: Deduplicate using a business key like order_id (UPSERT / ON CONFLICT), Insert into final table\\n5) Audit (simple)\\n• Write one load_audit row with: run_id, file_count, rows_loaded, status', '• Dynamic Task Mapping. (airflow.apache.org)\\n• S3KeySensor docs. (airflow.apache.org)\\n• Sensors concept. (airflow.apache.org)\\n• Postgres provider (operators/hooks). (airflow.apache.org)'],
        ['AFL-05', 'SLA-Based Alerting and Retry Strategy', 'Airflow', 'Design a DAG that intentionally simulates task failures and time delays using Python logic (no external API). Implement retry policies, exponential backoff, SLA definitions, and SLA miss callbacks to demonstrate production-grade failure handling.', '1. Clone the airflow-quickstart repo and start Airflow using ./start.sh https://github.com/SaiPurushoth/airflow-quickstart\\n2. Create a DAG with retry settings (retries, retry_delay, retry_exponential_backoff=True) and define an sla at task level.\\n3. Add a Python task that intentionally fails (using raise Exception() or random failure) and another task that sleeps to simulate SLA miss.\\n4. Implement on_failure_callback and sla_miss_callback functions to log/alert on failures and SLA violations.\\n5. Trigger multiple DAG runs and observe retries, exponential backoff behavior, and SLA miss logs in Airflow UI.', 'https://airflow.apache.org/docs/apache-airflow/stable/howto/sla-to-deadlines.html']
    ];

    usecases.forEach(usecase => {
        db.run(`INSERT INTO usecases (usecase_code, title, technology, description, steps, reference_links, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)`,
                usecase);
    });
});

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage: storage });

// Email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'arunkumar.nagaraj1995@gmail.com',
        pass: process.env.EMAIL_PASS || 'jore sqih zhis zljy'
    }
});

// Email template function
function createUseCaseEmail(participant, usecase) {
    return `
        <html>
        <head>
            <style>
                table { border-collapse: collapse; width: 100%; max-width: 600px; margin: 20px auto; }
                th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
                th { background-color: #f2f2f2; font-weight: bold; }
                .header { background-color: #4CAF50; color: white; text-align: center; padding: 20px; }
                .content { padding: 20px; }
                .steps { white-space: pre-line; }
            </style>
        </head>
        <body>
            <div class="header">
                <h2>🎉 Use Case Assignment - Rapid Upskilling Days</h2>
            </div>
            <div class="content">
                <p>Dear ${participant.name},</p>
                <p>Congratulations! You have been assigned the following use case:</p>
                
                <table>
                    <tr><th>Identifier</th><td>${usecase.usecase_code}</td></tr>
                    <tr><th>Title</th><td>${usecase.title}</td></tr>
                    <tr><th>Description</th><td>${usecase.description}</td></tr>
                    <tr><th>Steps</th><td class="steps">${usecase.steps || 'Steps will be provided separately'}</td></tr>
                    <tr><th>References</th><td class="steps">${usecase.reference_links || 'References will be provided separately'}</td></tr>
                </table>
                
                <p>Good luck with your implementation!</p>
                <p>Best regards,<br>Rapid Upskilling Days Team</p>
            </div>
        </body>
        </html>
    `;
}

// API Routes

// Get all batches
app.get('/api/batches', (req, res) => {
    db.all('SELECT * FROM batches ORDER BY created_at DESC', (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Create new batch
app.post('/api/batches', (req, res) => {
    const { name, location, edition, startDate } = req.body;
    
    db.run(`INSERT INTO batches (name, location, edition, start_date) VALUES (?, ?, ?, ?)`,
            [name, location, edition, startDate], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Batch created successfully', id: this.lastID });
    });
});

// Set active batch
app.put('/api/batches/:id/activate', (req, res) => {
    const batchId = req.params.id;
    
    db.serialize(() => {
        // Deactivate all batches
        db.run('UPDATE batches SET is_active = 0');
        // Activate selected batch
        db.run('UPDATE batches SET is_active = 1 WHERE id = ?', [batchId], function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ message: 'Batch activated successfully' });
        });
    });
});

// Deactivate batch
app.put('/api/batches/:id/deactivate', (req, res) => {
    const batchId = req.params.id;
    
    db.run('UPDATE batches SET is_active = 0 WHERE id = ?', [batchId], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (this.changes === 0) {
            res.status(404).json({ error: 'Batch not found' });
            return;
        }
        res.json({ message: 'Batch deactivated successfully' });
    });
});

// Get active batch
app.get('/api/batches/active', (req, res) => {
    db.get('SELECT * FROM batches WHERE is_active = 1', (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(row || null);
    });
});

// Get all participants for active batch
app.get('/api/participants', (req, res) => {
    db.all(`SELECT p.* FROM participants p 
            JOIN batches b ON p.batch_id = b.id 
            WHERE b.is_active = 1 
            ORDER BY p.name`, (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Add new participant
app.post('/api/participants', (req, res) => {
    const { name, designation, location, email } = req.body;
    
    // Get active batch
    db.get('SELECT id FROM batches WHERE is_active = 1', (err, activeBatch) => {
        if (err || !activeBatch) {
            res.status(400).json({ error: 'No active batch found' });
            return;
        }
        
        db.run(`INSERT INTO participants (name, designation, location, email, batch_id) VALUES (?, ?, ?, ?, ?)`,
                [name, designation, location, email, activeBatch.id], function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ message: 'Participant added successfully', id: this.lastID });
        });
    });
});

// Get available usecases
app.get('/api/usecases', (req, res) => {
    db.all('SELECT * FROM usecases WHERE is_active = 1 ORDER BY technology, title', (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Select random usecase for participant
app.post('/api/select-usecase', (req, res) => {
    const { participantId } = req.body;
    
    // Get active batch
    db.get('SELECT id FROM batches WHERE is_active = 1', (err, activeBatch) => {
        if (err || !activeBatch) {
            res.status(400).json({ error: 'No active batch found' });
            return;
        }
        
        // Get available usecases (not already selected in current batch)
        db.all(`SELECT u.* FROM usecases u 
                WHERE u.is_active = 1 
                AND u.id NOT IN (SELECT usecase_id FROM selections WHERE batch_id = ?)`,
                [activeBatch.id], (err, usecases) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            if (usecases.length === 0) {
                res.status(400).json({ error: 'No more usecases available' });
                return;
            }
            
            // Select random usecase
            const randomIndex = Math.floor(Math.random() * usecases.length);
            const selectedUsecase = usecases[randomIndex];
            
            // Insert selection
            db.run(`INSERT INTO selections (participant_id, usecase_id, batch_id) VALUES (?, ?, ?)`,
                    [participantId, selectedUsecase.id, activeBatch.id], function(err) {
                if (err) {
                    res.status(500).json({ error: err.message });
                    return;
                }
                
                // Get participant details
                db.get('SELECT * FROM participants WHERE id = ?', [participantId], async (err, participant) => {
                    if (err) {
                        res.status(500).json({ error: err.message });
                        return;
                    }
                    
                    // Send email if participant has email
                    console.log('Participant data:', participant);
                    if (participant.email) {
                        console.log('Attempting to send email to:', participant.email);
                        try {
                            const emailResult = await transporter.sendMail({
                                from: 'arunkumar.nagaraj1995@gmail.com',
                                to: participant.email,
                                subject: `Use Case Assignment: ${selectedUsecase.usecase_code} - ${selectedUsecase.title}`,
                                html: createUseCaseEmail(participant, selectedUsecase)
                            });
                            console.log('✅ Email sent successfully to:', participant.email);
                            console.log('Email result:', emailResult);
                        } catch (emailError) {
                            console.error('❌ Email sending failed:', emailError.message);
                            console.error('Full error:', emailError);
                        }
                    } else {
                        console.log('❌ No email address found for participant:', participant.name);
                    }
                    
                    res.json({
                        participant: participant,
                        usecase: selectedUsecase,
                        selectedAt: new Date().toISOString()
                    });
                });
            });
        });
    });
});

// Get all selections for active batch
app.get('/api/selections', (req, res) => {
    db.all(`SELECT s.*, p.name as participant_name, p.designation, p.location,
                   u.usecase_code, u.title as usecase_title, u.technology, u.description,
                   b.name as batch_name
            FROM selections s
            JOIN participants p ON s.participant_id = p.id
            JOIN usecases u ON s.usecase_id = u.id
            JOIN batches b ON s.batch_id = b.id
            WHERE b.is_active = 1
            ORDER BY s.selected_at DESC`, (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Get selections for specific batch
app.get('/api/selections/:batchId', (req, res) => {
    const batchId = req.params.batchId;
    db.all(`SELECT s.*, p.name as participant_name, p.designation, p.location,
                   u.usecase_code, u.title as usecase_title, u.technology, u.description,
                   b.name as batch_name
            FROM selections s
            JOIN participants p ON s.participant_id = p.id
            JOIN usecases u ON s.usecase_id = u.id
            JOIN batches b ON s.batch_id = b.id
            WHERE s.batch_id = ?
            ORDER BY s.selected_at DESC`, [batchId], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Export selections as Excel for specific batch
app.get('/api/export/:batchId', (req, res) => {
    const batchId = req.params.batchId;
    
    db.all(`SELECT 
                p.name as "Participant Name",
                p.designation as "Designation",
                p.location as "Location",
                u.usecase_code as "Use Case ID",
                u.title as "Use Case",
                u.technology as "Technology",
                u.description as "Description",
                datetime(s.selected_at, 'localtime') as "Selected At",
                b.name as "Event"
            FROM selections s
            JOIN participants p ON s.participant_id = p.id
            JOIN usecases u ON s.usecase_id = u.id
            JOIN batches b ON s.batch_id = b.id
            WHERE s.batch_id = ?
            ORDER BY s.selected_at ASC`, [batchId], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        if (rows.length === 0) {
            res.status(404).json({ error: 'No data found for this batch' });
            return;
        }
        
        // Create workbook and worksheet
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(rows);
        
        // Add worksheet to workbook
        const batchName = rows[0]['Event'] || `batch-${batchId}`;
        XLSX.utils.book_append_sheet(wb, ws, 'Selections');
        
        // Generate buffer
        const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
        
        // Set headers for file download
        res.setHeader('Content-Disposition', `attachment; filename="${batchName}-selections.xlsx"`);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        
        res.send(buffer);
    });
});

// Upload gallery image
app.post('/api/gallery/upload', upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }
    
    // Get active batch
    db.get('SELECT id FROM batches WHERE is_active = 1', (err, activeBatch) => {
        if (err || !activeBatch) {
            res.status(400).json({ error: 'No active batch found' });
            return;
        }
        
        db.run(`INSERT INTO gallery (filename, original_name, batch_id) VALUES (?, ?, ?)`,
                [req.file.filename, req.file.originalname, activeBatch.id], function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ message: 'Image uploaded successfully', id: this.lastID });
        });
    });
});

// Get gallery images for active batch
app.get('/api/gallery', (req, res) => {
    db.all(`SELECT g.* FROM gallery g 
            JOIN batches b ON g.batch_id = b.id 
            WHERE b.is_active = 1 
            ORDER BY g.uploaded_at DESC`, (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Submit feedback
app.post('/api/feedback', (req, res) => {
    const { participantName, rating, comment } = req.body;
    
    // Get active batch
    db.get('SELECT id FROM batches WHERE is_active = 1', (err, activeBatch) => {
        if (err || !activeBatch) {
            res.status(400).json({ error: 'No active batch found' });
            return;
        }
        
        db.run(`INSERT INTO feedback (participant_name, rating, comment, batch_id) VALUES (?, ?, ?, ?)`,
                [participantName, rating, comment, activeBatch.id], function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ message: 'Feedback submitted successfully', id: this.lastID });
        });
    });
});

// Get all feedback for active batch
app.get('/api/feedback', (req, res) => {
    db.all(`SELECT f.* FROM feedback f 
            JOIN batches b ON f.batch_id = b.id 
            WHERE b.is_active = 1 
            ORDER BY f.submitted_at DESC`, (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Delete selection
app.delete('/api/selections/:id', (req, res) => {
    const selectionId = req.params.id;
    
    db.run('DELETE FROM selections WHERE id = ?', [selectionId], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        if (this.changes === 0) {
            res.status(404).json({ error: 'Selection not found' });
            return;
        }
        
        res.json({ message: 'Selection deleted successfully' });
    });
});

// Test email endpoint
app.post('/api/test-email', async (req, res) => {
    try {
        await transporter.sendMail({
            from: 'arunkumar.nagaraj1995@gmail.com',
            to: 'arunkumar.nagaraj@presidio.com',
            subject: 'Test Email - Rapid Upskilling Days',
            html: '<h1>Test Email</h1><p>If you receive this, email is working!</p>'
        });
        res.json({ message: 'Test email sent successfully!' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Serve main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });