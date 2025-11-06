# Quick Start Guide 🚀

Get up and running with MongoDB Copy/Move Tool in 2 minutes!

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Start the Server

```bash
npm start
```

You should see:
```
🚀 MongoDB Copy/Move Tool is running on http://localhost:3000
📊 Web interface: http://localhost:3000
🔌 API endpoint: http://localhost:3000/api
```

## Step 3: Open Web Interface

Open your browser and go to: **http://localhost:3000**

## Quick Examples

### Example 1: Copy a Collection

1. Go to the "Copy Collections" tab
2. **Source MongoDB**:
   - Connection: `mongodb://localhost:27017`
   - Click "Test Connection" ✓
   - Click "Load Databases" and select your database
   - Click "Load Collections" and check the collections you want
3. **Destination MongoDB**:
   - Connection: `mongodb://localhost:27018` (or different instance)
   - Click "Test Connection" ✓
   - Click "Load Databases" and select destination database
4. Click **"Copy Selected Collections"** 🚀

### Example 2: Export Collection(s) to JSON

1. Go to the "Export Collections" tab
2. Enter connection string: `mongodb://localhost:27017`
3. Click "Test Connection" ✓
4. Load and select database
5. Load collections and check the ones you want to export
6. Use "Select All" if you want to export all collections
7. Click **"Export Selected Collections"** 📥
8. File downloads automatically!
   - Single collection = JSON file
   - Multiple collections = ZIP file with individual JSONs

### Example 3: Import JSON to MongoDB (Multiple Files Support!)

1. Go to the "Import Collections" tab
2. Enter connection string: `mongodb://localhost:27017`
3. Select an existing database OR enter a new database name
   - **Option A**: Load databases and select an existing one
   - **Option B**: Type a new database name to create it automatically
4. Select one or more JSON files (or a ZIP file containing JSONs)
   - Collection names are automatically taken from file names
   - Example: `users.json` → creates/updates `users` collection
   - You can select multiple JSON files at once (Ctrl/Cmd + Click)
   - Or upload a ZIP file containing multiple JSON files
5. Click **"Import Files"** 📤
6. See results for each imported collection!
   - If you created a new database, it will be mentioned in the success message

## Common MongoDB Connection Strings

### Local MongoDB
```
mongodb://localhost:27017
```

### MongoDB with Authentication
```
mongodb://username:password@localhost:27017
```

### MongoDB Atlas (Cloud)
```
mongodb+srv://username:password@cluster.mongodb.net/
```

### Docker MongoDB
```
mongodb://host.docker.internal:27017
```

## Tips 💡

- ✅ Always test connections before operations
- ✅ Use "Select All" / "Deselect All" buttons for bulk operations
- ✅ Use "Clear existing data" to replace collections
- ✅ Export collections as backups before major changes
- ✅ Multiple collections export automatically as a ZIP file
- ✅ Import multiple collections at once using multiple JSON files or a ZIP archive
- ✅ Collection names are auto-detected from file names during import
- ✅ Create new databases on-the-fly during import (no need to pre-create them)
- ✅ Check the status messages for operation results

## Need Help?

See the full [README.md](README.md) for detailed documentation and API reference.

---

Happy MongoDB managing! 🎉

