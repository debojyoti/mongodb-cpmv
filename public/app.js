// State management
const state = {
    sourceCollections: [],
    selectedCollections: []
};

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tabName = btn.dataset.tab;
        
        // Update buttons
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // Update content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');
    });
});

// Utility functions
function showLoading() {
    document.getElementById('loading-spinner').classList.add('active');
}

function hideLoading() {
    document.getElementById('loading-spinner').classList.remove('active');
}

function showStatus(message, type = 'info') {
    const statusEl = document.getElementById('status-message');
    statusEl.textContent = message;
    statusEl.className = `status-message ${type}`;
    
    setTimeout(() => {
        statusEl.className = 'status-message';
    }, 5000);
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// API functions
async function makeRequest(url, options = {}) {
    try {
        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Request failed');
        }
        
        return data;
    } catch (error) {
        throw error;
    }
}

// Test connection
async function testConnection(type) {
    const connectionInput = document.getElementById(`${type}-connection`);
    const connectionString = connectionInput.value.trim();
    
    if (!connectionString) {
        showStatus('Please enter a connection string', 'error');
        return;
    }
    
    showLoading();
    
    try {
        const result = await makeRequest('/api/test-connection', {
            method: 'POST',
            body: JSON.stringify({ connectionString })
        });
        
        if (result.success) {
            showStatus('✓ Connection successful!', 'success');
            document.getElementById(`${type}-database`).disabled = false;
        } else {
            showStatus('✗ ' + result.message, 'error');
        }
    } catch (error) {
        showStatus('✗ Connection failed: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// Load databases
async function loadDatabases(type) {
    const connectionInput = document.getElementById(`${type}-connection`);
    const databaseSelect = document.getElementById(`${type}-database`);
    const connectionString = connectionInput.value.trim();
    
    if (!connectionString) {
        showStatus('Please enter a connection string', 'error');
        return;
    }
    
    showLoading();
    
    try {
        const result = await makeRequest('/api/databases', {
            method: 'POST',
            body: JSON.stringify({ connectionString })
        });
        
        databaseSelect.innerHTML = '<option value="">Select database...</option>';
        result.databases.forEach(db => {
            const option = document.createElement('option');
            option.value = db;
            option.textContent = db;
            databaseSelect.appendChild(option);
        });
        
        databaseSelect.disabled = false;
        showStatus(`✓ Loaded ${result.databases.length} databases`, 'success');
    } catch (error) {
        showStatus('✗ Failed to load databases: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// Load collections
async function loadCollections(type) {
    const connectionInput = document.getElementById(`${type}-connection`);
    const databaseSelect = document.getElementById(`${type}-database`);
    const connectionString = connectionInput.value.trim();
    const database = databaseSelect.value;
    
    if (!connectionString || !database) {
        showStatus('Please select a database first', 'error');
        return;
    }
    
    showLoading();
    
    try {
        const result = await makeRequest('/api/collections', {
            method: 'POST',
            body: JSON.stringify({ connectionString, database })
        });
        
        if (type === 'source' || type === 'export') {
            // For copy and export tabs - show checkboxes
            const listEl = document.getElementById(`${type}-collections-list`);
            listEl.innerHTML = '';
            
            if (result.collections.length === 0) {
                listEl.innerHTML = '<p class="placeholder-text">No collections found</p>';
                return;
            }
            
            if (type === 'source') {
                state.sourceCollections = result.collections;
            }
            
            result.collections.forEach(collection => {
                const item = document.createElement('div');
                item.className = 'collection-item';
                item.innerHTML = `
                    <input type="checkbox" id="${type}-col-${collection}" value="${collection}">
                    <div class="collection-info">
                        <div class="collection-name">${collection}</div>
                        <div class="collection-stats">Click to select</div>
                    </div>
                `;
                
                item.addEventListener('click', (e) => {
                    if (e.target.type !== 'checkbox') {
                        const checkbox = item.querySelector('input[type="checkbox"]');
                        checkbox.checked = !checkbox.checked;
                    }
                });
                
                listEl.appendChild(item);
            });
            
            showStatus(`✓ Loaded ${result.collections.length} collections`, 'success');
        } else {
            // For import tab - show dropdown
            const collectionSelect = document.getElementById(`${type}-collection`);
            collectionSelect.innerHTML = '<option value="">Select collection...</option>';
            
            result.collections.forEach(col => {
                const option = document.createElement('option');
                option.value = col;
                option.textContent = col;
                collectionSelect.appendChild(option);
            });
            
            collectionSelect.disabled = false;
            showStatus(`✓ Loaded ${result.collections.length} collections`, 'success');
        }
    } catch (error) {
        showStatus('✗ Failed to load collections: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// Copy collections
async function copyCollections() {
    const sourceConnection = document.getElementById('source-connection').value.trim();
    const sourceDatabase = document.getElementById('source-database').value;
    const destConnection = document.getElementById('dest-connection').value.trim();
    const destDatabase = document.getElementById('dest-database').value;
    const clearExisting = document.getElementById('copy-clear-existing').checked;
    
    // Get selected collections
    const checkboxes = document.querySelectorAll('#source-collections-list input[type="checkbox"]:checked');
    const collections = Array.from(checkboxes).map(cb => cb.value);
    
    if (!sourceConnection || !sourceDatabase || !destConnection || !destDatabase) {
        showStatus('Please fill in all connection details', 'error');
        return;
    }
    
    if (collections.length === 0) {
        showStatus('Please select at least one collection to copy', 'error');
        return;
    }
    
    showLoading();
    
    try {
        const result = await makeRequest('/api/copy', {
            method: 'POST',
            body: JSON.stringify({
                sourceConnectionString: sourceConnection,
                sourceDatabase: sourceDatabase,
                destConnectionString: destConnection,
                destDatabase: destDatabase,
                collections: collections,
                clearExisting: clearExisting
            })
        });
        
        let successCount = 0;
        let failCount = 0;
        let message = 'Copy Results:\n';
        
        result.results.forEach(r => {
            if (r.success) {
                successCount++;
                message += `✓ ${r.collection}: ${r.message}\n`;
            } else {
                failCount++;
                message += `✗ ${r.collection}: ${r.message}\n`;
            }
        });
        
        const summary = `Copied ${successCount} of ${collections.length} collections successfully`;
        showStatus(summary + '\n\n' + message, failCount > 0 ? 'error' : 'success');
        
        console.log('Copy results:', result.results);
    } catch (error) {
        showStatus('✗ Copy failed: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// Export collections (multiple)
async function exportCollections() {
    const connectionString = document.getElementById('export-connection').value.trim();
    const database = document.getElementById('export-database').value;
    
    // Get selected collections
    const checkboxes = document.querySelectorAll('#export-collections-list input[type="checkbox"]:checked');
    const collections = Array.from(checkboxes).map(cb => cb.value);
    
    if (!connectionString || !database) {
        showStatus('Please fill in connection details', 'error');
        return;
    }
    
    if (collections.length === 0) {
        showStatus('Please select at least one collection to export', 'error');
        return;
    }
    
    showLoading();
    
    try {
        if (collections.length === 1) {
            // Single collection - export as JSON
            const result = await makeRequest('/api/export', {
                method: 'POST',
                body: JSON.stringify({ 
                    connectionString, 
                    database, 
                    collection: collections[0] 
                })
            });
            
            showStatus(`✓ ${result.message}. Downloading file...`, 'success');
            
            // Trigger download
            window.location.href = result.downloadUrl;
        } else {
            // Multiple collections - export as ZIP
            const result = await makeRequest('/api/export-bulk', {
                method: 'POST',
                body: JSON.stringify({ 
                    connectionString, 
                    database, 
                    collections 
                })
            });
            
            showStatus(`✓ ${result.message}. Downloading ZIP file...`, 'success');
            
            // Trigger download
            window.location.href = result.downloadUrl;
            
            console.log('Export results:', result.results);
        }
    } catch (error) {
        showStatus('✗ Export failed: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// Import collections (multiple files)
async function importCollections() {
    const connectionString = document.getElementById('import-connection').value.trim();
    const databaseSelect = document.getElementById('import-database').value;
    const newDatabaseInput = document.getElementById('import-new-database').value.trim();
    const fileInput = document.getElementById('import-files');
    const clearExisting = document.getElementById('import-clear-existing').checked;
    
    // Use new database name if provided, otherwise use selected database
    const database = newDatabaseInput || databaseSelect;
    
    if (!connectionString) {
        showStatus('Please enter a connection string', 'error');
        return;
    }
    
    if (!database) {
        showStatus('Please select an existing database or enter a new database name', 'error');
        return;
    }
    
    if (!fileInput.files || fileInput.files.length === 0) {
        showStatus('Please select at least one file to import', 'error');
        return;
    }
    
    showLoading();
    
    try {
        const formData = new FormData();
        
        // Add all selected files
        for (let i = 0; i < fileInput.files.length; i++) {
            formData.append('files', fileInput.files[i]);
        }
        
        formData.append('connectionString', connectionString);
        formData.append('database', database);
        formData.append('clearExisting', clearExisting);
        
        const response = await fetch('/api/import-bulk', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Import failed');
        }
        
        let successCount = 0;
        let failCount = 0;
        let message = 'Import Results:\n';
        
        result.results.forEach(r => {
            if (r.success) {
                successCount++;
                message += `✓ ${r.collection}: ${r.message}\n`;
            } else {
                failCount++;
                message += `✗ ${r.collection}: ${r.message}\n`;
            }
        });
        
        // Add note if new database was created
        const isNewDatabase = newDatabaseInput !== '';
        const dbNote = isNewDatabase ? ` to new database "${database}"` : ` to database "${database}"`;
        
        const summary = `Imported ${successCount} of ${result.results.length} collections successfully${dbNote}`;
        showStatus(summary + '\n\n' + message, failCount > 0 ? 'error' : 'success');
        
        // Clear file input and preview
        fileInput.value = '';
        document.getElementById('import-files-list').style.display = 'none';
        document.getElementById('import-files-preview').innerHTML = '';
        
        console.log('Import results:', result.results);
    } catch (error) {
        showStatus('✗ Import failed: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// Helper functions for selecting/deselecting all collections
function selectAllCollections(type) {
    const checkboxes = document.querySelectorAll(`#${type}-collections-list input[type="checkbox"]`);
    checkboxes.forEach(cb => cb.checked = true);
    showStatus(`✓ Selected all collections`, 'info');
}

function deselectAllCollections(type) {
    const checkboxes = document.querySelectorAll(`#${type}-collections-list input[type="checkbox"]`);
    checkboxes.forEach(cb => cb.checked = false);
    showStatus(`✓ Deselected all collections`, 'info');
}

// Show preview of selected files
function updateImportFilesPreview() {
    const fileInput = document.getElementById('import-files');
    const previewContainer = document.getElementById('import-files-preview');
    const listContainer = document.getElementById('import-files-list');
    
    if (!fileInput.files || fileInput.files.length === 0) {
        listContainer.style.display = 'none';
        return;
    }
    
    listContainer.style.display = 'block';
    previewContainer.innerHTML = '';
    
    Array.from(fileInput.files).forEach((file, index) => {
        const fileItem = document.createElement('div');
        fileItem.className = 'collection-item';
        
        // Get collection name from filename (remove extension)
        const collectionName = file.name.replace(/\.(json|zip)$/i, '');
        const fileSize = formatBytes(file.size);
        const fileType = file.name.toLowerCase().endsWith('.zip') ? 'ZIP Archive' : 'JSON File';
        
        fileItem.innerHTML = `
            <div class="collection-info">
                <div class="collection-name">${collectionName}</div>
                <div class="collection-stats">${fileType} - ${fileSize}</div>
            </div>
        `;
        
        previewContainer.appendChild(fileItem);
    });
}

// Handle database input changes for import
function handleImportDatabaseInput() {
    const newDatabaseInput = document.getElementById('import-new-database');
    const databaseSelect = document.getElementById('import-database');
    
    if (newDatabaseInput && databaseSelect) {
        // If user types in new database field, visually indicate it's being used
        if (newDatabaseInput.value.trim()) {
            databaseSelect.style.opacity = '0.5';
        } else {
            databaseSelect.style.opacity = '1';
        }
    }
}

function handleImportDatabaseSelect() {
    const newDatabaseInput = document.getElementById('import-new-database');
    const databaseSelect = document.getElementById('import-database');
    
    if (newDatabaseInput && databaseSelect) {
        // If user selects a database, clear the new database input
        if (databaseSelect.value) {
            newDatabaseInput.value = '';
            databaseSelect.style.opacity = '1';
        }
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('MongoDB Copy/Move Tool initialized');
    
    // Add file input change listener for preview
    const importFilesInput = document.getElementById('import-files');
    if (importFilesInput) {
        importFilesInput.addEventListener('change', updateImportFilesPreview);
    }
    
    // Add database input listeners for import
    const importNewDatabaseInput = document.getElementById('import-new-database');
    if (importNewDatabaseInput) {
        importNewDatabaseInput.addEventListener('input', handleImportDatabaseInput);
    }
    
    const importDatabaseSelect = document.getElementById('import-database');
    if (importDatabaseSelect) {
        importDatabaseSelect.addEventListener('change', handleImportDatabaseSelect);
    }
    
    // Check server health
    fetch('/api/health')
        .then(res => res.json())
        .then(data => {
            console.log('Server status:', data);
        })
        .catch(err => {
            console.error('Server health check failed:', err);
        });
});

