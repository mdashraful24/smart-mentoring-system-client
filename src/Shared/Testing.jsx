import React, { useState } from "react";

const Testing = () => {
  const [users, setUsers] = useState([]);

  const user = {
    id: 2,
    name: "sabbir",
    dept: "ice",
  };

  // Function to add a user
  const handleAdd = async () => {
    try {
      const response = await fetch("http://localhost:3000/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(user),
      });

      if (response.ok) {
        alert("User added successfully");
      } else {
        alert("Failed to add user");
      }
    } catch (error) {
      console.error("Error adding user:", error);
    }
  };

  // Function to fetch users
  const fetchUsers = async () => {
    try {
      const response = await fetch("http://localhost:3000/users");
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  return (
    <div>
      <button onClick={handleAdd} className="btn">
        Add data
      </button>
      <button onClick={fetchUsers} className="btn">
        Fetch data
      </button>

      <h2>Users</h2>
      <ul>
        {users.map((user) => (
          <li key={user.id}>
            {user.name} - {user.dept}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Testing;
