async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    throw new Error(
      "Could not connect to the student API. Make sure the app was started with npm run dev.",
      { cause: error },
    );
  }

  if (response.status === 204) return null;

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(result?.message || `The student API returned ${response.status}.`);
  }
  return result;
}

export async function getStudents() {
  const result = await request("/api/students");
  return result.students;
}

export function createStudent(student) {
  return request("/api/students", {
    method: "POST",
    body: JSON.stringify(student),
  });
}

export function updateStudent(id, student) {
  return request(`/api/students/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(student),
  });
}

export function deleteStudent(id) {
  return request(`/api/students/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
