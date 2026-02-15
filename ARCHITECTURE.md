# Water Network Optimizer - Architecture & Overview

## Executive Summary

The Water Network Optimizer is a full-stack web application designed to optimize pump operations in water distribution networks. By integrating advanced optimization algorithms (Genetic Algorithm and Brute Force) with EPANET hydraulic simulation, the system identifies pump speed configurations that minimize energy costs while maintaining required pressure levels throughout the network.

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        User Browser                         │
│                     (React Frontend)                        │
└────────────────┬───────────────────────────────────────────┘
                 │ HTTP/REST API
                 │
┌────────────────▼───────────────────────────────────────────┐
│                     FastAPI Backend                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              API Layer (main.py)                      │  │
│  │  - Route handlers                                     │  │
│  │  - Request validation                                 │  │
│  │  - Background task management                         │  │
│  └────────────┬─────────────────────────────────────────┘  │
│               │                                             │
│  ┌────────────▼─────────────────────────────────────────┐  │
│  │          Business Logic Layer                         │  │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────────┐  │  │
│  │  │ Network    │  │Optimizers  │  │  Simulation    │  │  │
│  │  │ Manager    │  │  - GA      │  │   Engine       │  │  │
│  │  │            │  │  - BF      │  │   (WNTR)       │  │  │
│  │  └────────────┘  └────────────┘  └────────────────┘  │  │
│  └──────────────────────────────────────────────────────┘  │
│               │                                             │
│  ┌────────────▼─────────────────────────────────────────┐  │
│  │           Data Storage Layer                          │  │
│  │  - In-memory task storage                             │  │
│  │  - Network file storage                               │  │
│  │  - Results caching                                    │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Technology Stack

#### Backend
- **Framework**: FastAPI 0.104+ (Python 3.9+)
- **Web Server**: Uvicorn with multiple workers
- **Simulation**: WNTR (Water Network Tool for Resilience)
- **Optimization**: Custom implementations using NumPy
- **Validation**: Pydantic models
- **Async Support**: Python asyncio

#### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS 3
- **Icons**: Lucide React
- **State Management**: React hooks (useState, useEffect)
- **HTTP Client**: Fetch API

#### Infrastructure
- **Containerization**: Docker
- **Orchestration**: Docker Compose
- **Web Server**: Nginx (for frontend)
- **API Documentation**: Swagger/OpenAPI 3

## Core Components

### 1. Backend Components

#### API Layer (`main.py`)
- **Purpose**: Handle HTTP requests and responses
- **Key Features**:
  - RESTful API endpoints
  - CORS middleware for cross-origin requests
  - Background task processing
  - File upload handling
  - Real-time progress tracking

#### Network Manager (`network_manager.py`)
- **Purpose**: EPANET network operations
- **Responsibilities**:
  - Load and parse .inp files
  - Modify network parameters
  - Run hydraulic simulations
  - Extract simulation results
  - Network validation

#### Optimizers (`optimizers.py`)
- **Purpose**: Implement optimization algorithms
- **Algorithms**:
  1. **Brute Force Optimizer**:
     - Exhaustive search through all combinations
     - Guarantees global optimum
     - Configurable step size
     - Progress tracking
  
  2. **Genetic Algorithm Optimizer**:
     - Population-based evolutionary search
     - Tournament selection
     - Arithmetic crossover
     - Gaussian mutation
     - Elitism strategy
     - Near-optimal solutions in less time

#### Models (`models.py`)
- **Purpose**: Data validation and serialization
- **Key Models**:
  - OptimizationRequest
  - SimulationRequest
  - NetworkInfo
  - OptimizationResult
  - TaskStatus

### 2. Frontend Components

#### App Component (`App.tsx`)
- **Purpose**: Main application container
- **Features**:
  - Tab navigation
  - State management
  - Real-time task polling
  - Error handling

#### NetworkUpload (`NetworkUpload.tsx`)
- **Purpose**: File upload interface
- **Features**:
  - Drag-and-drop support
  - File validation
  - Upload progress
  - Error display

#### NetworkInfo (`NetworkInfo.tsx`)
- **Purpose**: Display network statistics
- **Features**:
  - Junction, pipe, pump counts
  - Visual statistics cards
  - Pump list display

#### OptimizationConfig (`OptimizationConfig.tsx`)
- **Purpose**: Configure optimization parameters
- **Features**:
  - Algorithm selection (GA vs BF)
  - Parameter input forms
  - Validation
  - Submission handling

#### OptimizationResults (`OptimizationResults.tsx`)
- **Purpose**: Display optimization results
- **Features**:
  - Best solution highlighting
  - Solution table with sorting
  - Pressure visualization
  - Export functionality (CSV/JSON)

#### SimulationView (`SimulationView.tsx`)
- **Purpose**: Run manual simulations
- **Features**:
  - Duration configuration
  - Manual pump speed control
  - Pressure and flow results
  - Validity checking

## Data Flow

### Optimization Workflow

```
1. User uploads .inp file
   ↓
2. Backend parses network structure
   ↓
3. User selects algorithm and parameters
   ↓
4. Backend creates optimization task
   ↓
5. Background worker runs optimization
   │
   ├─→ For each solution:
   │   ├─ Set pump speeds
   │   ├─ Run WNTR simulation
   │   ├─ Calculate energy cost
   │   ├─ Validate pressures
   │   └─ Store if valid
   │
   ↓
6. Frontend polls task status
   ↓
7. Results returned to user
   ↓
8. User views/exports results
```

### Simulation Workflow

```
1. User sets pump speeds and duration
   ↓
2. Backend creates network copy
   ↓
3. WNTR runs hydraulic simulation
   ↓
4. Results extracted:
   - Node pressures
   - Link flows
   - Velocities
   - Head losses
   ↓
5. Results returned to frontend
   ↓
6. User views detailed data
```

## Optimization Algorithms

### Genetic Algorithm

**Population-based metaheuristic optimization**

**Process**:
1. Initialize random population of pump speeds
2. Evaluate fitness (energy cost) for each individual
3. Select parents using tournament selection
4. Create offspring through crossover
5. Apply mutation to introduce variation
6. Keep best individuals (elitism)
7. Repeat for N generations

**Advantages**:
- Fast convergence
- Handles complex search spaces
- Parallelizable
- Good for large networks

**Parameters**:
- Population size: 50-200
- Generations: 50-200
- Mutation rate: 0.05-0.2
- Crossover rate: 0.7-0.9

### Brute Force

**Exhaustive combinatorial search**

**Process**:
1. Generate all possible pump speed combinations
2. For each combination:
   - Run simulation
   - Calculate cost
   - Check pressure constraints
3. Sort valid solutions by cost
4. Return best solution

**Advantages**:
- Guaranteed global optimum
- No parameter tuning
- Deterministic results

**Considerations**:
- Computationally expensive
- Time increases exponentially
- Best for small networks or large step sizes

## Performance Characteristics

### Computational Complexity

**Genetic Algorithm**:
- Time: O(P × G × S)
  - P: Population size
  - G: Number of generations
  - S: Simulation time
- Space: O(P)

**Brute Force**:
- Time: O((1/Δ)^N × S)
  - Δ: Step size
  - N: Number of pumps
  - S: Simulation time
- Space: O(V)
  - V: Valid solutions

### Typical Performance

**Network Size**: 30 junctions, 35 pipes, 2 pumps

| Algorithm | Step/Pop | Generations | Time | Solutions |
|-----------|----------|-------------|------|-----------|
| GA | 50 | 100 | 2-5 min | ~50 |
| GA | 100 | 200 | 5-10 min | ~100 |
| BF | 0.01 | N/A | 20-30 min | ~10000 |
| BF | 0.05 | N/A | 2-3 min | ~400 |

## Security Considerations

### Current Implementation
- File type validation (.inp only)
- Request body size limits
- CORS configuration
- Temporary file storage
- Input sanitization via Pydantic

### Production Recommendations
1. **Authentication**:
   - Implement API key authentication
   - OAuth2/JWT tokens
   - User management system

2. **Authorization**:
   - Role-based access control
   - Network ownership
   - Usage quotas

3. **File Security**:
   - Virus scanning
   - File size limits (50MB max)
   - Secure file storage (S3, Azure Blob)
   - Automatic cleanup

4. **Rate Limiting**:
   - Per-user request limits
   - Concurrent task limits
   - IP-based throttling

5. **Infrastructure**:
   - HTTPS/TLS encryption
   - WAF (Web Application Firewall)
   - DDoS protection
   - Regular security audits

## Scalability

### Current Limitations
- In-memory task storage (lost on restart)
- Single-server deployment
- No database persistence
- No distributed processing

### Scaling Solutions

#### Horizontal Scaling
```
┌─────────┐
│  Load   │
│Balancer │
└────┬────┘
     │
     ├──→ Backend Instance 1 ┐
     ├──→ Backend Instance 2 ├──→ Shared Redis Cache
     └──→ Backend Instance 3 ┘         │
                                       └──→ PostgreSQL DB
```

**Implementation**:
1. Add Redis for shared task storage
2. Use PostgreSQL for network/results persistence
3. Implement message queue (Celery/RabbitMQ)
4. Deploy multiple backend instances
5. Use load balancer (Nginx/HAProxy)

#### Vertical Scaling
- Increase container resources
- Optimize algorithm parameters
- Implement caching strategies
- Use compiled libraries (Cython)

## Monitoring and Observability

### Metrics to Track
- API response times
- Optimization completion times
- Success/failure rates
- Resource utilization (CPU, memory)
- Network upload sizes
- Concurrent users

### Logging Strategy
- Structured logging (JSON format)
- Log levels: DEBUG, INFO, WARNING, ERROR
- Log aggregation (ELK stack, CloudWatch)
- Retention policies

### Health Checks
- `/health` endpoint
- Database connectivity
- Redis connectivity
- File system access
- WNTR availability

## Future Enhancements

### Short-term (1-3 months)
1. Database integration (PostgreSQL)
2. User authentication system
3. Network visualization (interactive graph)
4. Real-time simulation updates
5. More export formats

### Medium-term (3-6 months)
1. Multi-objective optimization
2. Time-varying demand patterns
3. Leak detection
4. Water quality optimization
5. Mobile app

### Long-term (6-12 months)
1. Machine learning for prediction
2. Integration with SCADA systems
3. Real-time control strategies
4. Multi-network optimization
5. Advanced visualization (3D, GIS)

## References

1. Brodziak, R., et al. (2016). "Decision support in sustainable management of water supply systems"
2. Rossman, L. A. (2000). "EPANET 2 Users Manual"
3. Klise, K. A., et al. (2017). "Water Network Tool for Resilience (WNTR) User Manual"
4. FastAPI Documentation: https://fastapi.tiangolo.com
5. React Documentation: https://react.dev

## Contact

For technical questions or contributions:
- Email: rudra4chauhan@gmail.com
- GitHub: [repository-url]

---

**Last Updated**: February 2026  
**Version**: 1.0.0  
**Status**: Production Ready
