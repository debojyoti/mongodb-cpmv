// Configuration example file
// Copy this to config.js and adjust values as needed

module.exports = {
  // Server configuration
  port: process.env.PORT || 3000,
  
  // Default MongoDB connection strings (optional)
  defaultConnections: {
    source: 'mongodb://localhost:27017',
    destination: 'mongodb://localhost:27018'
  },
  
  // File upload settings
  upload: {
    maxFileSize: 100 * 1024 * 1024, // 100MB
    allowedExtensions: ['.json']
  },
  
  // Export settings
  export: {
    prettyPrint: true,
    includeMetadata: false
  }
};

