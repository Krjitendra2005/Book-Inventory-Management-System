
from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3

app = Flask(__name__)
CORS(app)

DATABASE = "books.db"


# Database connection
def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


# Create books table
def create_table():
    conn = get_db()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            isbn TEXT,
            category TEXT,
            quantity INTEGER DEFAULT 0
        )
    """)

    conn.commit()
    conn.close()


# Home API
@app.route("/")
def home():
    return jsonify({
        "message": "Book Inventory Management API is running!"
    })


# Add new book
@app.route("/api/books", methods=["POST"])
def add_book():

    data = request.get_json()

    if not data or not data.get("title") or not data.get("author"):
        return jsonify({"error": "Title and author are required"}), 400

    conn = get_db()

    conn.execute("""
        INSERT INTO books (title, author, isbn, category, quantity)
        VALUES (?, ?, ?, ?, ?)
    """, (
        data["title"],
        data["author"],
        data.get("isbn", ""),
        data.get("category", ""),
        data.get("quantity", 0)
    ))

    conn.commit()
    conn.close()

    return jsonify({"message": "Book added successfully!"}), 201


# Get all books
@app.route("/api/books", methods=["GET"])
def get_books():

    conn = get_db()
    books = conn.execute("SELECT * FROM books").fetchall()
    conn.close()

    return jsonify([dict(book) for book in books])


# Search books
@app.route("/api/books/search", methods=["GET"])
def search_books():

    keyword = request.args.get("q", "")

    conn = get_db()

    books = conn.execute("""
        SELECT * FROM books
        WHERE title LIKE ? OR author LIKE ?
    """, (f"%{keyword}%", f"%{keyword}%")).fetchall()

    conn.close()

    return jsonify([dict(book) for book in books])


# Update book
@app.route("/api/books/<int:book_id>", methods=["PUT"])
def update_book(book_id):

    data = request.get_json()

    conn = get_db()

    result = conn.execute("""
        UPDATE books
        SET title=?, author=?, isbn=?, category=?, quantity=?
        WHERE id=?
    """, (
        data["title"],
        data["author"],
        data.get("isbn", ""),
        data.get("category", ""),
        data.get("quantity", 0),
        book_id
    ))

    conn.commit()
    conn.close()

    if result.rowcount == 0:
        return jsonify({"error": "Book not found"}), 404

    return jsonify({"message": "Book updated successfully!"})


# Delete book
@app.route("/api/books/<int:book_id>", methods=["DELETE"])
def delete_book(book_id):

    conn = get_db()

    result = conn.execute(
        "DELETE FROM books WHERE id=?",
        (book_id,)
    )

    conn.commit()
    conn.close()

    if result.rowcount == 0:
        return jsonify({"error": "Book not found"}), 404

    return jsonify({"message": "Book deleted successfully!"})


# Dashboard statistics
@app.route("/api/stats", methods=["GET"])
def get_stats():

    conn = get_db()

    stats = conn.execute("""
        SELECT
            COUNT(*) AS total_titles,
            COALESCE(SUM(quantity), 0) AS total_copies
        FROM books
    """).fetchone()

    conn.close()

    return jsonify(dict(stats))


if __name__ == "__main__":
    create_table()
    app.run(debug=True, port=5000)
