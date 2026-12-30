const form = document.getElementById("studentForm");
const nameInput = document.getElementById("name");
const ageInput = document.getElementById("age");
const studentList = document.getElementById("studentList");

// Local Docker uses the local API. Production uses the same-origin Vercel rewrite.
const API_BASE_URL = window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000"
    : "";

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const student = { name: nameInput.value.trim(), age: Number(ageInput.value) };

    try {
        const response = await fetch(`${API_BASE_URL}/api/students`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(student)
        });
        if (!response.ok) throw new Error("Failed to add student");
        form.reset();
        await loadStudents();
    } catch (error) {
        console.error(error);
        alert("Could not add student. Please try again.");
    }
});

async function loadStudents() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/students`);
        if (!response.ok) throw new Error("Failed to load students");
        const students = await response.json();
        studentList.replaceChildren();

        students.forEach((student) => {
            const li = document.createElement("li");
            const label = document.createElement("span");
            label.textContent = `${student.name} - ${student.age}`;
            const button = document.createElement("button");
            button.className = "delete";
            button.textContent = "Delete";
            button.addEventListener("click", () => deleteStudent(student.id));
            li.append(label, button);
            studentList.appendChild(li);
        });
    } catch (error) {
        console.error(error);
        studentList.textContent = "Unable to load students. Please try again.";
    }
}

async function deleteStudent(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/students/${id}`, {
            method: "DELETE"
        });
        if (!response.ok) throw new Error("Failed to delete student");
        await loadStudents();
    } catch (error) {
        console.error(error);
        alert("Could not delete student. Please try again.");
    }
}

loadStudents();
