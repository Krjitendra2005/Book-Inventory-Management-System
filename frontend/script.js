
const API_URL = "http://127.0.0.1:5000/api";

// Load all books
async function loadBooks() {
    try {
        const response = await fetch(`${API_URL}/books`);
        const books = await response.json();

        displayBooks(books);
        loadStats();

    } catch (error) {
        console.error("Error loading books:", error);
        document.getElementById("bookTable").innerHTML =
            `<tr><td colspan="6">Unable to connect to backend</td></tr>`;
    }
}

// Display books in table
function displayBooks(books) {
    const table = document.getElementById("bookTable");

    if (books.length === 0) {
        table.innerHTML =
            `<tr><td colspan="6">No books found</td></tr>`;
        return;
    }

    table.innerHTML = books.map(book => `
        <tr>
            <td>${book.id}</td>
            <td>${escapeHTML(book.title)}</td>
            <td>${escapeHTML(book.author)}</td>
            <td>${escapeHTML(book.category || "-")}</td>
            <td>${book.quantity}</td>
            <td>
                <button class="edit-btn"
                    onclick="editBook(${book.id})">Edit</button>
                <button class="delete-btn"
                    onclick="deleteBook(${book.id})">Delete</button>
            </td>
        </tr>
    `).join("");
}

// Prevent HTML injection
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Add new book
document.getElementById("bookForm")
.addEventListener("submit", async function(event) {

    event.preventDefault();

    const book = {
        title: document.getElementById("title").value.trim(),
        author: document.getElementById("author").value.trim(),
        isbn: document.getElementById("isbn").value.trim(),
        category: document.getElementById("category").value.trim(),
        quantity: Number(document.getElementById("quantity").value)
    };

    if (!book.title || !book.author || !Number.isInteger(book.quantity) || book.quantity < 0) {
        alert("Please enter valid book details.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/books`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(book)
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || "Unable to add book");
            return;
        }

        alert("Book added successfully!");
        this.reset();
        document.getElementById("quantity").value = 1;
        loadBooks();

    } catch (error) {
        alert("Backend connection failed!");
    }
});

// Search books
document.getElementById("searchInput")
.addEventListener("input", async function() {

    const keyword = this.value.trim();

    try {
        const response = await fetch(
            `${API_URL}/books/search?q=${encodeURIComponent(keyword)}`
        );

        const books = await response.json();
        displayBooks(books);

    } catch (error) {
        console.error("Search failed:", error);
    }
});

// Edit book
async function editBook(id) {

    const response = await fetch(`${API_URL}/books`);
    const books = await response.json();

    const book = books.find(item => item.id === id);

    if (!book) {
        alert("Book not found");
        return;
    }

    const title = prompt("Enter book title:", book.title);
    if (title === null) return;

    const author = prompt("Enter author:", book.author);
    if (author === null) return;

    const category = prompt("Enter category:", book.category);
    if (category === null) return;

    const quantityInput = prompt("Enter quantity:", book.quantity);
    if (quantityInput === null) return;

    const quantity = Number(quantityInput);

    if (!title.trim() || !author.trim() ||
        !Number.isInteger(quantity) || quantity < 0) {
        alert("Please enter valid details.");
        return;
    }

    const updatedBook = {
        title: title.trim(),
        author: author.trim(),
        isbn: book.isbn,
        category: category.trim(),
        quantity: quantity
    };

    const updateResponse = await fetch(`${API_URL}/books/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(updatedBook)
    });

    if (updateResponse.ok) {
        alert("Book updated successfully!");
        loadBooks();
    } else {
        alert("Unable to update book");
    }
}

// Delete book
async function deleteBook(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this book?"
    );

    if (!confirmDelete) return;

    const response = await fetch(`${API_URL}/books/${id}`, {
        method: "DELETE"
    });

    if (response.ok) {
        alert("Book deleted successfully!");
        loadBooks();
    } else {
        alert("Unable to delete book");
    }
}

// Dashboard statistics
async function loadStats() {

    try {
        const response = await fetch(`${API_URL}/stats`);
        const stats = await response.json();

        document.getElementById("totalBooks").textContent =
            stats.total_titles;

        document.getElementById("totalCopies").textContent =
            stats.total_copies;

    } catch (error) {
        console.error("Stats loading failed:", error);
    }
}

// Initial loading
loadBooks();
