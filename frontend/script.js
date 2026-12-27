const form = document.getElementById("studentForm");
const nameInput = document.getElementById("name");
const ageInput = document.getElementById("age");
const studentList = document.getElementById("studentList");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const student = {
        name: nameInput.value,
        age: Number(ageInput.value)
    };

    const response = await fetch("http://localhost:3000/students", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(student)
    });

    if (response.ok) {
        form.reset();
        loadStudents();
    } else {
        alert("Failed to add student");
    }
});

async function loadStudents() {
    const response = await fetch("http://localhost:3000/students");
    const students = await response.json();

    studentList.innerHTML = "";

    students.forEach(student => {
        const li = document.createElement("li");

        li.innerHTML = `
            ${student.name} - ${student.age}
            <button class="delete" onclick="deleteStudent(${student.id})">
                Delete
            </button>
        `;

        studentList.appendChild(li);
    });
}

async function deleteStudent(id) {
    const response = await fetch(`http://localhost:3000/students/${id}`, {
        method: "DELETE"
    });

    if (response.ok) {
        loadStudents();
    }
}

loadStudents();