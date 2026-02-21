const STORAGE_KEY = "student-management-v1";

const state = {
  students: [],
  keyword: "",
  editingId: null,
};

const form = document.getElementById("student-form");
const formTitle = document.getElementById("form-title");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit");
const searchInput = document.getElementById("search");
const summary = document.getElementById("summary");
const tableBody = document.getElementById("student-table-body");
const emptyTemplate = document.getElementById("empty-row-template");

const fields = {
  id: document.getElementById("student-id"),
  studentNo: document.getElementById("student-no"),
  name: document.getElementById("name"),
  age: document.getElementById("age"),
  className: document.getElementById("class-name"),
  phone: document.getElementById("phone"),
  note: document.getElementById("note"),
};

function loadStudents() {
  try {
    const cache = localStorage.getItem(STORAGE_KEY);
    state.students = cache ? JSON.parse(cache) : [];
  } catch {
    state.students = [];
  }
}

function persistStudents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.students));
}

function resetForm() {
  form.reset();
  fields.id.value = "";
  state.editingId = null;
  formTitle.textContent = "新增学生";
  submitBtn.textContent = "保存学生";
  cancelEditBtn.classList.add("hidden");
}

function fillForm(student) {
  fields.id.value = student.id;
  fields.studentNo.value = student.studentNo;
  fields.name.value = student.name;
  fields.age.value = student.age;
  fields.className.value = student.className;
  fields.phone.value = student.phone || "";
  fields.note.value = student.note || "";

  state.editingId = student.id;
  formTitle.textContent = "编辑学生";
  submitBtn.textContent = "更新学生";
  cancelEditBtn.classList.remove("hidden");
}

function toStudentRecord() {
  return {
    id: fields.id.value || crypto.randomUUID(),
    studentNo: fields.studentNo.value.trim(),
    name: fields.name.value.trim(),
    age: Number(fields.age.value),
    className: fields.className.value.trim(),
    phone: fields.phone.value.trim(),
    note: fields.note.value.trim(),
    updatedAt: new Date().toISOString(),
  };
}

function isDuplicateStudentNo(studentNo, ignoreId = null) {
  return state.students.some(
    (item) => item.studentNo === studentNo && item.id !== ignoreId,
  );
}

function saveStudent(event) {
  event.preventDefault();
  const payload = toStudentRecord();

  if (isDuplicateStudentNo(payload.studentNo, state.editingId)) {
    alert("学号已存在，请使用唯一学号。");
    return;
  }

  if (state.editingId) {
    state.students = state.students.map((item) =>
      item.id === state.editingId ? payload : item,
    );
  } else {
    state.students.unshift(payload);
  }

  persistStudents();
  renderTable();
  resetForm();
}

function deleteStudent(id) {
  const ok = confirm("确认删除该学生吗？该操作不可恢复。");
  if (!ok) return;

  state.students = state.students.filter((item) => item.id !== id);
  persistStudents();
  renderTable();

  if (state.editingId === id) {
    resetForm();
  }
}

function renderTable() {
  const keyword = state.keyword.trim().toLowerCase();
  const filtered = state.students.filter((item) => {
    if (!keyword) return true;
    return [item.studentNo, item.name, item.className]
      .join("|")
      .toLowerCase()
      .includes(keyword);
  });

  summary.textContent = `共 ${state.students.length} 名学生，当前显示 ${filtered.length} 条。`;

  tableBody.innerHTML = "";
  if (!filtered.length) {
    tableBody.append(emptyTemplate.content.cloneNode(true));
    return;
  }

  filtered.forEach((student) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${student.studentNo}</td>
      <td>${student.name}</td>
      <td>${student.age}</td>
      <td>${student.className}</td>
      <td>${student.phone || "-"}</td>
      <td>${student.note || "-"}</td>
      <td>
        <div class="actions">
          <button type="button" class="ghost small" data-action="edit" data-id="${student.id}">编辑</button>
          <button type="button" class="danger small" data-action="delete" data-id="${student.id}">删除</button>
        </div>
      </td>
    `;
    tableBody.append(tr);
  });
}

form.addEventListener("submit", saveStudent);
cancelEditBtn.addEventListener("click", resetForm);
searchInput.addEventListener("input", (event) => {
  state.keyword = event.target.value;
  renderTable();
});

tableBody.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  const id = target.dataset.id;
  const action = target.dataset.action;
  if (!id || !action) return;

  const student = state.students.find((item) => item.id === id);
  if (!student) return;

  if (action === "edit") {
    fillForm(student);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (action === "delete") {
    deleteStudent(id);
  }
});

loadStudents();
renderTable();
