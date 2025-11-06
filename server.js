const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const archiver = require('archiver');
const AdmZip = require('adm-zip');
const mongoService = require('./services/mongoService');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure directories exist
const uploadsDir = path.join(__dirname, 'uploads');
const downloadsDir = path.join(__dirname, 'downloads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
if (!fs.existsSync(downloadsDir)) fs.mkdirSync(downloadsDir);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

// Middleware
app.use(cors());
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// API Routes

/**
 * Test MongoDB connection
 */
app.post('/api/test-connection', async (req, res) => {
  try {
    const { connectionString } = req.body;
    if (!connectionString) {
      return res.status(400).json({ error: 'Connection string is required' });
    }
    const result = await mongoService.testConnection(connectionString);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get all databases
 */
app.post('/api/databases', async (req, res) => {
  try {
    const { connectionString } = req.body;
    if (!connectionString) {
      return res.status(400).json({ error: 'Connection string is required' });
    }
    const databases = await mongoService.getDatabases(connectionString);
    res.json({ databases });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get all collections from a database
 */
app.post('/api/collections', async (req, res) => {
  try {
    const { connectionString, database } = req.body;
    if (!connectionString || !database) {
      return res.status(400).json({ error: 'Connection string and database are required' });
    }
    const collections = await mongoService.getCollections(connectionString, database);
    res.json({ collections });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get collection statistics
 */
app.post('/api/collection-stats', async (req, res) => {
  try {
    const { connectionString, database, collection } = req.body;
    if (!connectionString || !database || !collection) {
      return res.status(400).json({ error: 'Connection string, database, and collection are required' });
    }
    const stats = await mongoService.getCollectionStats(connectionString, database, collection);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Export collection to JSON file
 */
app.post('/api/export', async (req, res) => {
  try {
    const { connectionString, database, collection } = req.body;
    if (!connectionString || !database || !collection) {
      return res.status(400).json({ error: 'Connection string, database, and collection are required' });
    }
    
    const data = await mongoService.exportCollection(connectionString, database, collection);
    
    const filename = `${database}_${collection}_${Date.now()}.json`;
    const filepath = path.join(downloadsDir, filename);
    
    fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
    
    res.json({
      success: true,
      message: `Exported ${data.length} documents`,
      filename: filename,
      downloadUrl: `/api/download/${filename}`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Export multiple collections to ZIP file
 */
app.post('/api/export-bulk', async (req, res) => {
  try {
    const { connectionString, database, collections } = req.body;
    if (!connectionString || !database || !collections) {
      return res.status(400).json({ error: 'Connection string, database, and collections are required' });
    }
    
    if (!Array.isArray(collections) || collections.length === 0) {
      return res.status(400).json({ error: 'Collections must be a non-empty array' });
    }

    const timestamp = Date.now();
    const zipFilename = `${database}_export_${timestamp}.zip`;
    const zipFilepath = path.join(downloadsDir, zipFilename);
    
    // Create a write stream for the zip file
    const output = fs.createWriteStream(zipFilepath);
    const archive = archiver('zip', {
      zlib: { level: 9 } // Maximum compression
    });
    
    // Pipe archive data to the file
    archive.pipe(output);
    
    let totalDocuments = 0;
    const exportResults = [];
    
    // Export each collection
    for (const collection of collections) {
      try {
        const data = await mongoService.exportCollection(connectionString, database, collection);
        const jsonContent = JSON.stringify(data, null, 2);
        
        // Add the JSON file to the archive
        archive.append(jsonContent, { name: `${collection}.json` });
        
        totalDocuments += data.length;
        exportResults.push({
          collection: collection,
          success: true,
          documentCount: data.length
        });
      } catch (error) {
        exportResults.push({
          collection: collection,
          success: false,
          error: error.message
        });
      }
    }
    
    // Finalize the archive
    await archive.finalize();
    
    // Wait for the output stream to finish
    await new Promise((resolve, reject) => {
      output.on('close', resolve);
      output.on('error', reject);
    });
    
    const successCount = exportResults.filter(r => r.success).length;
    
    res.json({
      success: true,
      message: `Exported ${successCount} of ${collections.length} collections (${totalDocuments} total documents)`,
      filename: zipFilename,
      downloadUrl: `/api/download/${zipFilename}`,
      results: exportResults
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Download exported JSON file
 */
app.get('/api/download/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filepath = path.join(downloadsDir, filename);
    
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    res.download(filepath, filename, (err) => {
      if (err) {
        console.error('Error downloading file:', err);
      }
      // Optionally delete the file after download
      // fs.unlinkSync(filepath);
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Import collection from uploaded JSON file
 */
app.post('/api/import-file', upload.single('file'), async (req, res) => {
  try {
    const { connectionString, database, collection, clearExisting } = req.body;
    
    if (!connectionString || !database || !collection || !req.file) {
      return res.status(400).json({ error: 'All fields and file are required' });
    }
    
    const fileContent = fs.readFileSync(req.file.path, 'utf8');
    const data = JSON.parse(fileContent);
    
    if (!Array.isArray(data)) {
      return res.status(400).json({ error: 'JSON file must contain an array of documents' });
    }
    
    const options = {
      clearExisting: clearExisting === 'true' || clearExisting === true
    };
    
    const result = await mongoService.importCollection(
      connectionString,
      database,
      collection,
      data,
      options
    );
    
    // Clean up uploaded file
    fs.unlinkSync(req.file.path);
    
    res.json(result);
  } catch (error) {
    // Clean up uploaded file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: error.message });
  }
});

/**
 * Import collection from JSON data (direct)
 */
app.post('/api/import', async (req, res) => {
  try {
    const { connectionString, database, collection, data, clearExisting } = req.body;
    
    if (!connectionString || !database || !collection || !data) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    if (!Array.isArray(data)) {
      return res.status(400).json({ error: 'Data must be an array of documents' });
    }
    
    const options = {
      clearExisting: clearExisting === true
    };
    
    const result = await mongoService.importCollection(
      connectionString,
      database,
      collection,
      data,
      options
    );
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Import multiple collections from uploaded files (supports JSON and ZIP)
 */
app.post('/api/import-bulk', upload.array('files', 50), async (req, res) => {
  const uploadedFiles = [];
  
  try {
    const { connectionString, database, clearExisting } = req.body;
    
    if (!connectionString || !database || !req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'Connection string, database, and files are required' });
    }
    
    const options = {
      clearExisting: clearExisting === 'true' || clearExisting === true
    };
    
    const results = [];
    const jsonFiles = [];
    
    // Process each uploaded file
    for (const file of req.files) {
      uploadedFiles.push(file.path);
      
      if (file.originalname.toLowerCase().endsWith('.zip')) {
        // Handle ZIP file - extract and process each JSON file inside
        try {
          const zip = new AdmZip(file.path);
          const zipEntries = zip.getEntries();
          
          for (const entry of zipEntries) {
            if (!entry.isDirectory && entry.entryName.toLowerCase().endsWith('.json')) {
              const jsonContent = entry.getData().toString('utf8');
              const collectionName = path.basename(entry.entryName, '.json');
              
              jsonFiles.push({
                collection: collectionName,
                data: jsonContent,
                source: `${file.originalname}/${entry.entryName}`
              });
            }
          }
        } catch (error) {
          results.push({
            collection: file.originalname,
            success: false,
            message: `Failed to extract ZIP: ${error.message}`
          });
        }
      } else if (file.originalname.toLowerCase().endsWith('.json')) {
        // Handle JSON file
        const fileContent = fs.readFileSync(file.path, 'utf8');
        const collectionName = path.basename(file.originalname, '.json');
        
        jsonFiles.push({
          collection: collectionName,
          data: fileContent,
          source: file.originalname
        });
      } else {
        results.push({
          collection: file.originalname,
          success: false,
          message: 'Unsupported file format. Only .json and .zip files are supported'
        });
      }
    }
    
    // Import each JSON file to MongoDB
    for (const jsonFile of jsonFiles) {
      try {
        const data = JSON.parse(jsonFile.data);
        
        if (!Array.isArray(data)) {
          results.push({
            collection: jsonFile.collection,
            success: false,
            message: 'JSON file must contain an array of documents'
          });
          continue;
        }
        
        const result = await mongoService.importCollection(
          connectionString,
          database,
          jsonFile.collection,
          data,
          options
        );
        
        results.push({
          collection: jsonFile.collection,
          success: result.success,
          message: result.message,
          insertedCount: result.insertedCount
        });
      } catch (error) {
        results.push({
          collection: jsonFile.collection,
          success: false,
          message: error.message
        });
      }
    }
    
    // Clean up uploaded files
    for (const filePath of uploadedFiles) {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    
    const successCount = results.filter(r => r.success).length;
    
    res.json({
      success: successCount > 0,
      message: `Imported ${successCount} of ${results.length} collections`,
      results: results
    });
  } catch (error) {
    // Clean up uploaded files on error
    for (const filePath of uploadedFiles) {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    res.status(500).json({ error: error.message });
  }
});

/**
 * Copy collection from source to destination
 */
app.post('/api/copy', async (req, res) => {
  try {
    const {
      sourceConnectionString,
      sourceDatabase,
      destConnectionString,
      destDatabase,
      collections,
      clearExisting
    } = req.body;
    
    if (!sourceConnectionString || !sourceDatabase || !destConnectionString || !destDatabase || !collections) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    if (!Array.isArray(collections) || collections.length === 0) {
      return res.status(400).json({ error: 'Collections must be a non-empty array' });
    }
    
    const options = {
      clearExisting: clearExisting === true
    };
    
    const results = await mongoService.copyMultipleCollections(
      sourceConnectionString,
      sourceDatabase,
      destConnectionString,
      destDatabase,
      collections,
      options
    );
    
    res.json({ results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 MongoDB Copy/Move Tool is running on http://localhost:${PORT}`);
  console.log(`📊 Web interface: http://localhost:${PORT}`);
  console.log(`🔌 API endpoint: http://localhost:${PORT}/api`);
});

