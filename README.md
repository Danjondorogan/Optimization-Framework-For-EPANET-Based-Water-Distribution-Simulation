# Optimization Framework for EPANET-Based Water Distribution Simulation

## Overview

This project is a full-stack framework for simulation and optimization of water distribution networks using EPANET models. It allows users to upload network files, run hydraulic simulations, configure optimization parameters, and visualize system performance through a web interface.

The system integrates:

* **FastAPI backend** for simulation and optimization
* **React + TypeScript frontend** for interactive visualization
* **WNTR (Water Network Tool for Resilience)** for hydraulic analysis
* **EPANET (.inp)** models for real-world network evaluation

---

## Key Features

* Upload EPANET `.inp` files
* Run hydraulic simulations
* Configure optimization parameters
* View optimization results and performance metrics
* Interactive web interface
* Docker-based deployment support

---

## Project Structure

```
project-root/
│
├── backend/
│   ├── main.py
│   ├── models.py
│   ├── network_manager.py
│   ├── optimizers.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── index.html
│
├── data/
│   └── Przykladv_2.inp
│
├── docker-compose.yml
├── nginx.conf
├── ARCHITECTURE.md
├── DEPLOYMENT.md
└── README.md
```

---

## Architecture

The system follows a client-server architecture:

Frontend (React)
→ Sends requests to FastAPI
→ Backend processes EPANET model using WNTR
→ Optimization executed
→ Results returned and visualized

---

## Installation & Setup

### Prerequisites

* Python 3.10 or 3.11
* Node.js (v18+ recommended)
* Git

---

### Backend Setup

```
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Backend runs at:

```
http://127.0.0.1:8000
```

API documentation:

```
http://127.0.0.1:8000/docs
```

---

### Frontend Setup

```
cd frontend
npm install
npm run dev
```

Frontend runs at:

```
http://localhost:5173
```

---

## Sample Dataset

A sample EPANET network is included:

```
data/Przykladv_2.inp
```

This file was used to generate optimization results and can be used for testing.

Users can also upload their own `.inp` files through the frontend interface.

---

## Running with Docker

```
docker-compose up --build
```

---

## Usage Workflow

1. Start backend and frontend
2. Open the web interface
3. Upload an EPANET `.inp` file
4. Configure optimization parameters
5. Run simulation
6. View and analyze results

---

## Technologies Used

* Python
* FastAPI
* WNTR
* EPANET
* React
* TypeScript
* Vite
* Docker
* Nginx

---

## Deployment

See **DEPLOYMENT.md** for production setup instructions.

---

## Author

**Rudrapriya Chauhan**
GitHub: https://github.com/Danjondorogan
Email: [rudra4chauhan@gmail.com](mailto:rudra4chauhan@gmail.com)

---

## Future Improvements

* Multi-objective optimization
* Cloud deployment
* Advanced network visualization
* Result export and reporting
