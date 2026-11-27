import React, { useState } from "react";
import "../styles/adminDrivers.css";


function AdminDrivers() {
  const [drivers, setDrivers] = useState([
    {
      id: 1,
      name: "Ramesh",
      phone: "9876543210",
      cabNumber: "TN48AB1234",
      status: "AVAILABLE",
    },
    {
      id: 2,
      name: "Suresh",
      phone: "9876543211",
      cabNumber: "TN48AB2345",
      status: "AVAILABLE",
    },
  ]);
    const [newDriver, setNewDriver] = useState({
  name: "",
  phone: "",
  cabNumber: "",
});

 const addDriver = () => {
  if (!newDriver.name || !newDriver.phone || !newDriver.cabNumber) {
    alert("Please fill all driver details");
    return;
  }

  const driver = {
    id: Date.now(),
    ...newDriver,
    status: "AVAILABLE",
  };

  setDrivers([...drivers, driver]);

  setNewDriver({
    name: "",
    phone: "",
    cabNumber: "",
  });
};

  const toggleStatus = (id) => {
    const updated = drivers.map((driver) =>
      driver.id === id
        ? {
            ...driver,
            status:
              driver.status === "AVAILABLE"
                ? "BUSY"
                : "AVAILABLE",
          }
        : driver
    );

    setDrivers(updated);
  };

  return (
    <div className="admin-drivers">

      <h2>🚖 Driver Management</h2>

        <div className="add-driver-form">
  <h3>Add New Driver</h3>

  <input
    placeholder="Driver Name"
    value={newDriver.name}
    onChange={(e) =>
      setNewDriver({ ...newDriver, name: e.target.value })
    }
  />

  <input
    placeholder="Driver Phone"
    value={newDriver.phone}
    onChange={(e) =>
      setNewDriver({ ...newDriver, phone: e.target.value })
    }
  />

  <input
    placeholder="Cab Number"
    value={newDriver.cabNumber}
    onChange={(e) =>
      setNewDriver({ ...newDriver, cabNumber: e.target.value })
    }
  />

  <button onClick={addDriver}>Add Driver</button>
</div>

      {drivers.map((driver) => (
        <div
          className="driver-card"
          key={driver.id}
        >
          <h3>{driver.name}</h3>

          <p>
            Mobile: {driver.phone}
          </p>

          <p>
            Cab No: {driver.cabNumber}
          </p>

          <p>
            Status: {driver.status}
          </p>

          <button
            onClick={() =>
              toggleStatus(driver.id)
            }
          >
            Change Status
          </button>
        </div>
      ))}

    </div>
  );
}

export default AdminDrivers;