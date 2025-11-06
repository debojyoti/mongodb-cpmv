const { MongoClient } = require('mongodb');

class MongoService {
  constructor() {
    this.connections = new Map();
  }

  /**
   * Test MongoDB connection
   */
  async testConnection(connectionString) {
    let client;
    try {
      client = new MongoClient(connectionString);
      await client.connect();
      await client.db().admin().ping();
      return { success: true, message: 'Connection successful' };
    } catch (error) {
      return { success: false, message: error.message };
    } finally {
      if (client) {
        await client.close();
      }
    }
  }

  /**
   * Get all databases from a MongoDB instance
   */
  async getDatabases(connectionString) {
    let client;
    try {
      client = new MongoClient(connectionString);
      await client.connect();
      const adminDb = client.db().admin();
      const { databases } = await adminDb.listDatabases();
      return databases.map(db => db.name);
    } catch (error) {
      throw new Error(`Failed to get databases: ${error.message}`);
    } finally {
      if (client) {
        await client.close();
      }
    }
  }

  /**
   * Get all collections from a database
   */
  async getCollections(connectionString, dbName) {
    let client;
    try {
      client = new MongoClient(connectionString);
      await client.connect();
      const db = client.db(dbName);
      const collections = await db.listCollections().toArray();
      return collections.map(col => col.name);
    } catch (error) {
      throw new Error(`Failed to get collections: ${error.message}`);
    } finally {
      if (client) {
        await client.close();
      }
    }
  }

  /**
   * Get collection stats (document count, size, etc.)
   */
  async getCollectionStats(connectionString, dbName, collectionName) {
    let client;
    try {
      client = new MongoClient(connectionString);
      await client.connect();
      const db = client.db(dbName);
      const stats = await db.collection(collectionName).stats();
      const count = await db.collection(collectionName).countDocuments();
      return {
        name: collectionName,
        count: count,
        size: stats.size,
        avgObjSize: stats.avgObjSize,
        storageSize: stats.storageSize
      };
    } catch (error) {
      throw new Error(`Failed to get collection stats: ${error.message}`);
    } finally {
      if (client) {
        await client.close();
      }
    }
  }

  /**
   * Export collection to JSON
   */
  async exportCollection(connectionString, dbName, collectionName) {
    let client;
    try {
      client = new MongoClient(connectionString);
      await client.connect();
      const db = client.db(dbName);
      const collection = db.collection(collectionName);
      const documents = await collection.find({}).toArray();
      return documents;
    } catch (error) {
      throw new Error(`Failed to export collection: ${error.message}`);
    } finally {
      if (client) {
        await client.close();
      }
    }
  }

  /**
   * Import collection from JSON data
   */
  async importCollection(connectionString, dbName, collectionName, data, options = {}) {
    let client;
    try {
      client = new MongoClient(connectionString);
      await client.connect();
      const db = client.db(dbName);
      const collection = db.collection(collectionName);

      // Clear existing data if requested
      if (options.clearExisting) {
        await collection.deleteMany({});
      }

      if (data.length > 0) {
        const result = await collection.insertMany(data, { ordered: false });
        return {
          success: true,
          insertedCount: result.insertedCount,
          message: `Successfully imported ${result.insertedCount} documents`
        };
      }

      return {
        success: true,
        insertedCount: 0,
        message: 'No documents to import'
      };
    } catch (error) {
      // Handle duplicate key errors gracefully
      if (error.code === 11000) {
        const insertedCount = error.result ? error.result.nInserted : 0;
        return {
          success: true,
          insertedCount: insertedCount,
          message: `Imported ${insertedCount} documents (some duplicates were skipped)`
        };
      }
      throw new Error(`Failed to import collection: ${error.message}`);
    } finally {
      if (client) {
        await client.close();
      }
    }
  }

  /**
   * Copy collection from source to destination
   */
  async copyCollection(sourceConn, sourceDb, destConn, destDb, collectionName, options = {}) {
    try {
      // Export from source
      const data = await this.exportCollection(sourceConn, sourceDb, collectionName);
      
      // Import to destination
      const result = await this.importCollection(destConn, destDb, collectionName, data, options);
      
      return result;
    } catch (error) {
      throw new Error(`Failed to copy collection: ${error.message}`);
    }
  }

  /**
   * Copy multiple collections
   */
  async copyMultipleCollections(sourceConn, sourceDb, destConn, destDb, collectionNames, options = {}) {
    const results = [];
    
    for (const collectionName of collectionNames) {
      try {
        const result = await this.copyCollection(
          sourceConn, 
          sourceDb, 
          destConn, 
          destDb, 
          collectionName, 
          options
        );
        results.push({
          collection: collectionName,
          ...result
        });
      } catch (error) {
        results.push({
          collection: collectionName,
          success: false,
          message: error.message
        });
      }
    }
    
    return results;
  }
}

module.exports = new MongoService();

