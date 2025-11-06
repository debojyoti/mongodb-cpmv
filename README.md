# MongoDB Copy/Move Tool 🗄️

A powerful Node.js/Express.js application for managing MongoDB collections with a beautiful web interface. Copy collections between MongoDB instances, export collections to JSON files, and import JSON files back into MongoDB - all from a single, user-friendly interface.

## Features ✨

- **Copy Collections**: Transfer multiple collections between different MongoDB instances simultaneously
- **Export Collections**: Download single or multiple collections as JSON (or ZIP for multiple)
- **Import Collections**: Upload multiple JSON files or ZIP archives to MongoDB instances
- **Multiple Selection**: Select multiple collections at once for copy/export operations
- **Bulk Import**: Import multiple collections at once - select multiple JSON files or upload a ZIP archive
- **Create Database on Import**: Create new databases on-the-fly during import without pre-creating them
- **Bulk Operations**: "Select All" / "Deselect All" buttons for easy collection management
- **Multiple Connections**: Connect to different MongoDB instances
- **Web Interface**: Modern, responsive UI served from the same port
- **Connection Testing**: Verify MongoDB connections before operations
- **Clear Options**: Option to clear existing data before importing
- **Real-time Feedback**: Progress updates and detailed operation results
- **Smart Export**: Single collections export as JSON, multiple collections automatically packaged as ZIP

## Prerequisites 📋

- Node.js (v14 or higher)
- npm or yarn
- MongoDB instances (local or remote)

## Installation 🚀

1. **Clone or navigate to the project directory**:
```bash
cd mongodb-cpmv
```

2. **Install dependencies**:
```bash
npm install
```

3. **Configure environment (optional)**:
   
   The application uses port 3000 by default. To change it, set the PORT environment variable:
```bash
export PORT=3000  # Linux/Mac
set PORT=3000     # Windows
```

## Usage 🎯

### Starting the Server

**Development mode** (with auto-restart):
```bash
npm run dev
```

**Production mode**:
```bash
npm start
```

The server will start and display:
```
🚀 MongoDB Copy/Move Tool is running on http://localhost:3000
📊 Web interface: http://localhost:3000
🔌 API endpoint: http://localhost:3000/api
```

### Using the Web Interface

1. Open your browser and navigate to `http://localhost:3000`

2. **Copy Collections Tab**:
   - Enter source MongoDB connection string
   - Test the connection
   - Load and select the source database
   - Load collections and select which ones to copy (multiple selection supported)
   - Use "Select All" / "Deselect All" buttons for convenience
   - Enter destination MongoDB connection string
   - Test and select destination database
   - Optionally check "Clear existing data" to replace destination collections
   - Click "Copy Selected Collections"

3. **Export Collections Tab**:
   - Enter MongoDB connection string
   - Select database
   - Load and select collections to export (multiple selection supported)
   - Use "Select All" / "Deselect All" buttons for convenience
   - Click "Export Selected Collections"
   - Single collection exports as JSON file
   - Multiple collections export as a ZIP file containing individual JSON files

4. **Import Collections Tab**:
   - Enter destination MongoDB connection string
   - Select an existing database OR enter a name for a new database
   - Select one or more JSON files, or a ZIP file containing JSON files
   - Collection names are automatically taken from file names (without extension)
   - Optionally check "Clear existing data"
   - Click "Import Files"
   - Notes: 
     - You can import multiple collections at once by selecting multiple JSON files or uploading a single ZIP archive
     - New databases are created automatically when you enter a name in the "Create New Database" field

### MongoDB Connection String Format

Examples of valid connection strings:

```
mongodb://localhost:27017
mongodb://username:password@localhost:27017
mongodb://host1:27017,host2:27017/database?replicaSet=mySet
mongodb+srv://username:password@cluster.mongodb.net/
```

## API Endpoints 🔌

The application also provides RESTful API endpoints:

### Test Connection
```http
POST /api/test-connection
Content-Type: application/json

{
  "connectionString": "mongodb://localhost:27017"
}
```

### Get Databases
```http
POST /api/databases
Content-Type: application/json

{
  "connectionString": "mongodb://localhost:27017"
}
```

### Get Collections
```http
POST /api/collections
Content-Type: application/json

{
  "connectionString": "mongodb://localhost:27017",
  "database": "myDatabase"
}
```

### Export Collection (Single)
```http
POST /api/export
Content-Type: application/json

{
  "connectionString": "mongodb://localhost:27017",
  "database": "myDatabase",
  "collection": "myCollection"
}
```

### Export Collections (Multiple - Bulk)
```http
POST /api/export-bulk
Content-Type: application/json

{
  "connectionString": "mongodb://localhost:27017",
  "database": "myDatabase",
  "collections": ["collection1", "collection2", "collection3"]
}
```
**Response**: Returns a ZIP file containing individual JSON files for each collection.

### Import Collection (with JSON data)
```http
POST /api/import
Content-Type: application/json

{
  "connectionString": "mongodb://localhost:27017",
  "database": "myDatabase",
  "collection": "myCollection",
  "data": [...],
  "clearExisting": false
}
```

### Import Collection (with file upload - single)
```http
POST /api/import-file
Content-Type: multipart/form-data

file: <JSON file>
connectionString: mongodb://localhost:27017
database: myDatabase
collection: myCollection
clearExisting: false
```

### Import Collections (with multiple files - bulk)
```http
POST /api/import-bulk
Content-Type: multipart/form-data

files: <JSON file 1>
files: <JSON file 2>
files: <JSON file N> or <ZIP file containing JSON files>
connectionString: mongodb://localhost:27017
database: myDatabase
clearExisting: false
```
**Note**: Collection names are automatically extracted from file names (e.g., `users.json` → collection name: `users`). ZIP files are extracted and each JSON file inside is imported as a separate collection.

### Copy Collections
```http
POST /api/copy
Content-Type: application/json

{
  "sourceConnectionString": "mongodb://localhost:27017",
  "sourceDatabase": "sourceDB",
  "destConnectionString": "mongodb://localhost:27018",
  "destDatabase": "destDB",
  "collections": ["collection1", "collection2"],
  "clearExisting": false
}
```

### Health Check
```http
GET /api/health
```

## Project Structure 📁

```
mongodb-cpmv/
├── server.js                 # Express server and API routes
├── services/
│   └── mongoService.js      # MongoDB operations service
├── public/
│   ├── index.html           # Web interface
│   ├── styles.css           # Styling
│   └── app.js               # Frontend JavaScript
├── uploads/                 # Temporary upload directory
├── downloads/              # Temporary download directory
├── package.json            # Dependencies and scripts
├── .gitignore             # Git ignore rules
└── README.md              # This file
```

## Security Considerations 🔒

- **Connection Strings**: Never commit connection strings with credentials to version control
- **Network Access**: Ensure your MongoDB instances are properly secured
- **File Size**: Large collections may take time to process and consume memory
- **Validation**: Always validate data before importing to production databases
- **Access Control**: Consider adding authentication to the web interface for production use

## Troubleshooting 🔧

### Connection Fails
- Verify MongoDB instance is running
- Check connection string format
- Ensure network access to MongoDB instance
- Verify credentials if using authentication

### Large Collection Timeouts
- For very large collections (millions of documents), consider:
  - Using MongoDB's native tools (mongodump/mongorestore)
  - Implementing pagination in the export/import process
  - Increasing Node.js memory limit: `node --max-old-space-size=4096 server.js`

### Port Already in Use
- Change the PORT environment variable
- Stop any other application using port 3000

## Development 💻

### Adding New Features

1. **Backend**: Add routes in `server.js` and services in `services/mongoService.js`
2. **Frontend**: Update `public/index.html`, `public/styles.css`, and `public/app.js`
3. **Testing**: Test with various MongoDB versions and connection types

### Code Style

- Use ES6+ features where appropriate
- Follow async/await pattern for asynchronous operations
- Add error handling for all database operations
- Provide user-friendly error messages

## Contributing 🤝

Contributions are welcome! Please feel free to submit issues or pull requests.

## License 📄

MIT License - feel free to use this tool in your projects.

## Support 💬

If you encounter any issues or have questions, please:
1. Check the troubleshooting section
2. Review MongoDB connection string format
3. Verify all prerequisites are installed
4. Check server logs for detailed error messages

## Future Enhancements 🚀

Potential features for future versions:
- [ ] Authentication and user management
- [ ] Scheduled backups
- [ ] Incremental sync
- [ ] Data transformation during copy
- [ ] Index copying
- [ ] Progress bars for large operations
- [ ] Collection filtering/querying before export
- [ ] Multiple collection export in single file
- [ ] Compression for exports
- [ ] Cloud storage integration (S3, GCS, etc.)

---

Made with ❤️ for MongoDB management

