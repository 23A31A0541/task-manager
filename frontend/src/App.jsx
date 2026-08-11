import { useEffect, useState } from "react";
import "./App.css";

const API = "https://task-manager-backend-3xg1.onrender.com/api";

function App() {
  const [page, setPage] = useState("login");
  const [token, setToken] = useState(localStorage.getItem("token") || "");

  const [tasks, setTasks] = useState([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [taskLoading, setTaskLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [registerData, setRegisterData] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [loginData, setLoginData] = useState({
    email: "",
    password: ""
  });

  // =========================
  // CHECK EXISTING LOGIN
  // =========================
  useEffect(() => {
    if (token) {
      setPage("dashboard");
      getTasks(token);
    }
  }, []);

  // =========================
  // REGISTER
  // =========================
  const register = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(registerData)
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Registration failed");
        return;
      }

      alert("Registration successful!");

      setRegisterData({
        name: "",
        email: "",
        password: ""
      });

      setPage("login");
    } catch (error) {
      console.error(error);
      alert("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // LOGIN
  // =========================
  const login = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(loginData)
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Login failed");
        return;
      }

      localStorage.setItem("token", data.token);

      setToken(data.token);
      setPage("dashboard");

      await getTasks(data.token);
    } catch (error) {
      console.error(error);
      alert("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // GET TASKS
  // =========================
  const getTasks = async (authToken = token) => {
    try {
      const response = await fetch(`${API}/tasks`, {
        headers: {
          Authorization: authToken
        }
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          alert("Session expired. Please login again.");
          logout();
        } else {
          alert(data.message || "Unable to load tasks");
        }

        return;
      }

      setTasks(data);
    } catch (error) {
      console.error(error);
    }
  };

  // =========================
  // ADD / UPDATE TASK
  // =========================
  const saveTask = async (e) => {
    e.preventDefault();

    if (!taskTitle.trim()) {
      alert("Please enter a task");
      return;
    }

    setTaskLoading(true);

    try {
      const isEditing = Boolean(editingId);

      const url = isEditing
        ? `${API}/tasks/${editingId}`
        : `${API}/tasks`;

      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: token
        },
        body: JSON.stringify({
          title: taskTitle.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          alert("Session expired. Please login again.");
          logout();
          return;
        }

        alert(data.message || "Task operation failed");
        return;
      }

      // Add new task to current list
      if (!isEditing) {
        if (data.task) {
          setTasks((currentTasks) => [
            ...currentTasks,
            data.task
          ]);
        }
      }

      // Replace edited task in current list
      if (isEditing) {
        if (data.task) {
          setTasks((currentTasks) =>
            currentTasks.map((task) =>
              task._id === data.task._id
                ? data.task
                : task
            )
          );
        }
      }

      setTaskTitle("");
      setEditingId(null);
    } catch (error) {
      console.error(error);
      alert("Unable to connect to the server. Please try again.");
    } finally {
      setTaskLoading(false);
    }
  };

  // =========================
  // DELETE TASK
  // =========================
  const deleteTask = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const response = await fetch(`${API}/tasks/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: token
        }
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          alert("Session expired. Please login again.");
          logout();
          return;
        }

        alert(data.message || "Delete failed");
        return;
      }

      // Remove task immediately from UI
      setTasks((currentTasks) =>
        currentTasks.filter((task) => task._id !== id)
      );
    } catch (error) {
      console.error(error);
      alert("Unable to connect to the server. Please try again.");
    }
  };

  // =========================
  // COMPLETE / UNCOMPLETE
  // =========================
  const toggleComplete = async (id) => {
    try {
      const response = await fetch(
        `${API}/tasks/${id}/complete`,
        {
          method: "PUT",
          headers: {
            Authorization: token
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          alert("Session expired. Please login again.");
          logout();
          return;
        }

        alert(data.message || "Unable to update task");
        return;
      }

      // Replace the task immediately
      if (data.task) {
        setTasks((currentTasks) =>
          currentTasks.map((task) =>
            task._id === data.task._id
              ? data.task
              : task
          )
        );
      }
    } catch (error) {
      console.error(error);
      alert("Unable to connect to the server. Please try again.");
    }
  };

  // =========================
  // SEARCH + FILTER
  // =========================
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      (filter === "completed" && task.completed) ||
      (filter === "pending" && !task.completed);

    return matchesSearch && matchesFilter;
  });

  // =========================
  // LOGOUT
  // =========================
  const logout = () => {
    localStorage.removeItem("token");

    setToken("");
    setTasks([]);
    setTaskTitle("");
    setEditingId(null);
    setSearch("");
    setFilter("all");

    setPage("login");
  };

  // =========================
  // LOGIN PAGE
  // =========================
  if (page === "login") {
    return (
      <div className="container">
        <div className="card">
          <h1>Task Manager</h1>

          <p className="subtitle">
            Login to manage your tasks
          </p>

          <form onSubmit={login}>
            <input
              type="email"
              placeholder="Email"
              value={loginData.email}
              onChange={(e) =>
                setLoginData({
                  ...loginData,
                  email: e.target.value
                })
              }
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={loginData.password}
              onChange={(e) =>
                setLoginData({
                  ...loginData,
                  password: e.target.value
                })
              }
              required
            />

            <button
              type="submit"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <p>
            Don't have an account?{" "}
            <span
              className="link"
              onClick={() => setPage("register")}
            >
              Register
            </span>
          </p>
        </div>
      </div>
    );
  }

  // =========================
  // REGISTER PAGE
  // =========================
  if (page === "register") {
    return (
      <div className="container">
        <div className="card">
          <h1>Create Account</h1>

          <p className="subtitle">
            Register for Task Manager
          </p>

          <form onSubmit={register}>
            <input
              type="text"
              placeholder="Name"
              value={registerData.name}
              onChange={(e) =>
                setRegisterData({
                  ...registerData,
                  name: e.target.value
                })
              }
              required
            />

            <input
              type="email"
              placeholder="Email"
              value={registerData.email}
              onChange={(e) =>
                setRegisterData({
                  ...registerData,
                  email: e.target.value
                })
              }
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={registerData.password}
              onChange={(e) =>
                setRegisterData({
                  ...registerData,
                  password: e.target.value
                })
              }
              required
            />

            <button
              type="submit"
              disabled={loading}
            >
              {loading ? "Creating..." : "Register"}
            </button>
          </form>

          <p>
            Already have an account?{" "}
            <span
              className="link"
              onClick={() => setPage("login")}
            >
              Login
            </span>
          </p>
        </div>
      </div>
    );
  }

  // =========================
  // DASHBOARD
  // =========================
  return (
    <div className="dashboard">
      <header>
        <div>
          <h1>Task Manager</h1>

          <p>
            Manage your daily tasks
          </p>
        </div>

        <button
          className="logout"
          onClick={logout}
        >
          Logout
        </button>
      </header>

      <main>
        {/* STATISTICS */}
        <div className="stats">
          <div className="stat-card">
            <h3>Total Tasks</h3>
            <p>{tasks.length}</p>
          </div>

          <div className="stat-card">
            <h3>Completed</h3>
            <p>
              {tasks.filter(
                (task) => task.completed
              ).length}
            </p>
          </div>

          <div className="stat-card">
            <h3>Pending</h3>
            <p>
              {tasks.filter(
                (task) => !task.completed
              ).length}
            </p>
          </div>
        </div>

        {/* ADD / UPDATE FORM */}
        <form
          className="task-form"
          onSubmit={saveTask}
        >
          <input
            type="text"
            placeholder="What do you need to do?"
            value={taskTitle}
            onChange={(e) =>
              setTaskTitle(e.target.value)
            }
          />

          <button
            type="submit"
            disabled={taskLoading}
          >
            {taskLoading
              ? "Saving..."
              : editingId
              ? "Update Task"
              : "Add Task"}
          </button>

          {editingId && (
            <button
              type="button"
              className="cancel"
              onClick={() => {
                setEditingId(null);
                setTaskTitle("");
              }}
            >
              Cancel
            </button>
          )}
        </form>

        {/* TASKS */}
        <div className="tasks">
          <div className="task-header">
            <h2>Your Tasks</h2>

            <div className="filters">
              <button
                type="button"
                className={
                  filter === "all"
                    ? "active-filter"
                    : ""
                }
                onClick={() =>
                  setFilter("all")
                }
              >
                All
              </button>

              <button
                type="button"
                className={
                  filter === "pending"
                    ? "active-filter"
                    : ""
                }
                onClick={() =>
                  setFilter("pending")
                }
              >
                Pending
              </button>

              <button
                type="button"
                className={
                  filter === "completed"
                    ? "active-filter"
                    : ""
                }
                onClick={() =>
                  setFilter("completed")
                }
              >
                Completed
              </button>
            </div>
          </div>

          {/* SEARCH */}
          <input
            className="search-input"
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
          />

          {/* TASK LIST */}
          {filteredTasks.length === 0 ? (
            <div className="empty">
              {search
                ? "No tasks match your search."
                : filter === "completed"
                ? "No completed tasks."
                : filter === "pending"
                ? "No pending tasks."
                : "No tasks yet. Add your first task!"}
            </div>
          ) : (
            filteredTasks.map((task) => (
              <div
                className={
                  task.completed
                    ? "task task-completed"
                    : "task"
                }
                key={task._id}
              >
                <div className="task-content">
                  <span
                    className={
                      task.completed
                        ? "completed"
                        : ""
                    }
                  >
                    {task.title}
                  </span>
                </div>

                <div className="task-actions">
                  <button
                    type="button"
                    className="complete"
                    onClick={() =>
                      toggleComplete(task._id)
                    }
                  >
                    {task.completed
                      ? "Undo"
                      : "Complete"}
                  </button>

                  <button
                    type="button"
                    className="edit"
                    onClick={() => {
                      setEditingId(task._id);
                      setTaskTitle(task.title);

                      window.scrollTo({
                        top: 0,
                        behavior: "smooth"
                      });
                    }}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="delete"
                    onClick={() =>
                      deleteTask(task._id)
                    }
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}

export default App;