// ===========================
// Student Attendance App
// ===========================

class AttendanceApp {
    constructor() {
        // DOM Elements
        this.studentIdInput = document.getElementById('studentIdInput');
        this.studentNameInput = document.getElementById('studentNameInput');
        this.checkInBtn = document.getElementById('checkInBtn');
        this.statusMessage = document.getElementById('statusMessage');
        this.historyTableBody = document.getElementById('historyTableBody');
        this.clearBtn = document.getElementById('clearBtn');
        this.totalCheckInsDisplay = document.getElementById('totalCheckInsTop');
        this.uniqueStudentsDisplay = document.getElementById('uniqueStudentsToday');
        this.searchInput = document.getElementById('searchInput');
        this.clockDisplay = document.getElementById('clockTime');

        // Local Storage Key
        this.storageKey = 'attendanceRecords';

        // Filter state
        this.filteredRecords = [];
        this.currentSearchTerm = '';

        // Initialize
        this.init();
    }

    init() {
        // Load existing records
        this.loadRecords();

        // Event Listeners
        this.checkInBtn.addEventListener('click', () => this.handleCheckIn());
        this.studentIdInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.studentNameInput.focus();
        });
        this.studentNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleCheckIn();
        });
        this.clearBtn.addEventListener('click', () => this.handleClearAll());
        document.getElementById('exportBtn').addEventListener('click', () => this.exportToCSV());
        this.searchInput.addEventListener('input', (e) => this.handleSearch(e));

        // Initialize clock and update every second
        this.updateClock();
        setInterval(() => this.updateClock(), 1000);

        // Display initial history
        this.displayHistory();
    }

    // Get current date in YYYY-MM-DD format
    getCurrentDate() {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // Get current time in HH:MM:SS format
    getCurrentTime() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        return `${hours}:${minutes}:${seconds}`;
    }

    // Update clock display
    updateClock() {
        const timeString = this.getCurrentTime();
        this.clockDisplay.textContent = timeString;
    }

    // Handle Check-In
    handleCheckIn() {
        const studentId = this.studentIdInput.value.trim();
        const studentName = this.studentNameInput.value.trim();

        // Validation
        if (!studentId) {
            this.showStatus('Please enter a Student ID', 'error');
            this.studentIdInput.focus();
            return;
        }

        if (!studentName) {
            this.showStatus('Please enter a Student Name', 'error');
            this.studentNameInput.focus();
            return;
        }

        if (studentId.length < 2) {
            this.showStatus('Student ID must be at least 2 characters', 'error');
            return;
        }

        if (studentName.length < 2) {
            this.showStatus('Student Name must be at least 2 characters', 'error');
            return;
        }

        // Create check-in record
        const record = {
            id: Date.now(), // Unique ID for deletion
            studentId: studentId,
            studentName: studentName,
            date: this.getCurrentDate(),
            time: this.getCurrentTime()
        };

        // Add to records
        this.records.push(record);

        // Save to localStorage
        this.saveRecords();

        // Update display
        this.displayHistory();

        // Show success message
        this.showStatus(`✓ ${studentName} (${studentId}) checked in successfully!`, 'success');

        // Clear inputs
        this.studentIdInput.value = '';
        this.studentNameInput.value = '';
        this.studentIdInput.focus();
    }

    // Show status message
    showStatus(message, type) {
        this.statusMessage.textContent = message;
        this.statusMessage.className = `status-message ${type}`;

        // Clear message after 3 seconds
        setTimeout(() => {
            this.statusMessage.textContent = '';
            this.statusMessage.className = 'status-message';
        }, 3000);
    }

    // Handle search/filter
    handleSearch(event) {
        this.currentSearchTerm = event.target.value.trim().toLowerCase();
        this.displayHistory();
    }

    // Filter records based on search term
    filterRecords(records) {
        if (!this.currentSearchTerm) {
            return records;
        }

        return records.filter(record => {
            const studentId = record.studentId.toLowerCase();
            const studentName = record.studentName.toLowerCase();
            return studentId.includes(this.currentSearchTerm) || studentName.includes(this.currentSearchTerm);
        });
    }

    // Display history in table
    displayHistory() {
        // Clear existing rows
        this.historyTableBody.innerHTML = '';

        if (this.records.length === 0) {
            // Show empty state
            const emptyRow = document.createElement('tr');
            emptyRow.className = 'empty-row';
            emptyRow.innerHTML = '<td colspan="5">No check-ins yet. Start by checking in a student.</td>';
            this.historyTableBody.appendChild(emptyRow);
            this.updateStats();
            return;
        }

        // Sort records by date and time (newest first)
        const sortedRecords = [...this.records].sort((a, b) => {
            const dateA = new Date(`${a.date} ${a.time}`);
            const dateB = new Date(`${b.date} ${b.time}`);
            return dateB - dateA;
        });

        // Filter records based on search term
        this.filteredRecords = this.filterRecords(sortedRecords);

        // Show empty state if no results match search
        if (this.filteredRecords.length === 0) {
            const emptyRow = document.createElement('tr');
            emptyRow.className = 'empty-row';
            emptyRow.innerHTML = '<td colspan="5">No matching check-ins found.</td>';
            this.historyTableBody.appendChild(emptyRow);
            this.updateStats();
            return;
        }

        // Create table rows
        this.filteredRecords.forEach((record) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${this.escapeHtml(record.studentId)}</td>
                <td>${this.escapeHtml(record.studentName)}</td>
                <td>${record.date}</td>
                <td>${record.time}</td>
                <td>
                    <button class="delete-btn" onclick="app.deleteRecord(${record.id})">
                        Delete
                    </button>
                </td>
            `;
            this.historyTableBody.appendChild(row);
        });

        // Update statistics
        this.updateStats();
    }

    // Delete a single record
    deleteRecord(recordId) {
        if (confirm('Are you sure you want to delete this record?')) {
            this.records = this.records.filter(record => record.id !== recordId);
            this.saveRecords();
            this.displayHistory();
            this.showStatus('Record deleted successfully', 'success');
        }
    }

    // Clear all records
    handleClearAll() {
        if (this.records.length === 0) {
            this.showStatus('No records to clear', 'error');
            return;
        }

        if (confirm('Are you sure you want to delete ALL check-in records? This cannot be undone.')) {
            this.records = [];
            this.saveRecords();
            this.displayHistory();
            this.showStatus('All records cleared', 'success');
        }
    }

    // Get today's date
    getTodayDate() {
        return this.getCurrentDate();
    }

    // Get unique students today
    getUniqeStudentsToday() {
        const today = this.getTodayDate();
        const todaysRecords = this.records.filter(record => record.date === today);
        const uniqueStudentIds = new Set(todaysRecords.map(record => record.studentId));
        return uniqueStudentIds.size;
    }

    // Update statistics
    updateStats() {
        this.totalCheckInsDisplay.textContent = this.records.length;
        this.uniqueStudentsDisplay.textContent = this.getUniqeStudentsToday();
    }

    // Save records to localStorage
    saveRecords() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.records));
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            this.showStatus('Error saving data', 'error');
        }
    }

    // Load records from localStorage
    loadRecords() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            this.records = stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Error loading from localStorage:', error);
            this.records = [];
        }
    }

    // Escape HTML to prevent XSS
    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    // Export to CSV
    exportToCSV() {
        if (this.records.length === 0) {
            this.showStatus('No records to export', 'error');
            return;
        }

        try {
            // CSV Headers
            const headers = ['Student ID', 'Student Name', 'Date', 'Time'];
            const csvContent = [];

            // Add headers
            csvContent.push(headers.map(h => this.escapeCSV(h)).join(','));

            // Sort records by date and time (newest first) for consistency with display
            const sortedRecords = [...this.records].sort((a, b) => {
                const dateA = new Date(`${a.date} ${a.time}`);
                const dateB = new Date(`${b.date} ${b.time}`);
                return dateB - dateA;
            });

            // Add records
            sortedRecords.forEach((record) => {
                const row = [
                    this.escapeCSV(record.studentId),
                    this.escapeCSV(record.studentName),
                    record.date,
                    record.time
                ];
                csvContent.push(row.join(','));
            });

            // Create CSV string
            const csvString = csvContent.join('\n');

            // Create blob
            const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });

            // Create download link
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);

            // Set link attributes
            link.setAttribute('href', url);
            link.setAttribute('download', `attendance_log_${this.getCurrentDate()}.csv`);
            link.style.visibility = 'hidden';

            // Trigger download
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Clean up
            URL.revokeObjectURL(url);

            // Show success message
            this.showStatus(`✓ Exported ${this.records.length} record(s) to CSV`, 'success');
        } catch (error) {
            console.error('Error exporting to CSV:', error);
            this.showStatus('Error exporting to CSV', 'error');
        }
    }

    // Escape CSV special characters
    escapeCSV(text) {
        // Escape double quotes by doubling them
        const escaped = String(text).replace(/"/g, '""');
        // Wrap in quotes if contains comma, newline, or quotes
        if (escaped.includes(',') || escaped.includes('\n') || escaped.includes('"')) {
            return `"${escaped}"`;
        }
        return escaped;
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new AttendanceApp();
});
