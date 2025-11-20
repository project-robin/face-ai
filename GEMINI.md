# GEMINI.md

## Project Overview

**FACE│SCIENT** is a full-stack AI-powered facial analysis application that provides scientific, evidence-based aesthetic assessments. The application combines modern web technologies with advanced AI capabilities to deliver real-time facial analysis and transformation previews.

The frontend is a single-page application built with **React**, **Vite**, and **TypeScript**. It uses **Tailwind CSS** for styling and **Supabase** for authentication and database services. The backend is a set of serverless functions that handle tasks like AI analysis, image processing, and API authentication.

## Building and Running

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account
- Gemini API key

### Installation and Execution

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/project-robin/face-ai.git
    cd face-ai
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Configure environment variables:**

    Create a `.env` file in the root directory for the frontend:
    ```
    VITE_SUPABASE_URL=your_supabase_project_url
    VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
    VITE_GEMINI_API_KEY=your_gemini_api_key
    ```

    Create a `.env` file in the `backend` directory for the backend:
    ```
    GEMINI_API_KEY=your_gemini_api_key
    SUPABASE_URL=your_supabase_project_url
    SUPABASE_SERVICE_KEY=your_supabase_service_role_key
    ```

4.  **Run the database migrations:**

    Copy the contents of `setup-database.sql` and `database/transformation_images_schema.sql` into the Supabase SQL Editor and run the queries.

5.  **Start the development servers:**

    -   **Frontend:**
        ```bash
        npm run dev
        ```
        The frontend will be available at `http://localhost:5173`.

    -   **Backend:**
        ```bash
        node backend/server.js
        ```
        The backend will be running on `http://localhost:3001`.

### Other Scripts

-   `npm run build`: Build the application for production.
-   `npm run lint`: Lint the codebase.
-   `npm run typecheck`: Run the TypeScript compiler to check for type errors.

## Development Conventions

### Code Style

-   The project uses **ESLint** for linting. The configuration can be found in `eslint.config.js`.
-   The project follows standard TypeScript and React best practices.

### Testing

-   The project has a `security-tests` directory with manual security tests.
-   The `src/components/StyleCheck/__tests__` directory contains a unit test for the `StyleCheckReport` component.
-   The testing strategy is outlined in the `ARCHITECTURE.md` file.

### Contribution Guidelines

-   Contribution guidelines are available in `CONTRIBUTING.md`.
