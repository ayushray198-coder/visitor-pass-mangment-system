# Backend feature modules

Each business area lives in `modules/<feature>` and owns its HTTP routes, request controller, application service, persistence repository, and Mongoose models.

| Module | Responsibility | API prefix |
| --- | --- | --- |
| `auth` | Sign-in, registration, profile, and password recovery | `/api/auth` |
| `users` | Organization staff access and account administration | `/api/users` |
| `visitors` | Organization visitor directory | `/api/visitor` |
| `appointments` | Visit requests and approval flow | `/api/appointment` |
| `passes` | QR access pass generation and lookup | `/api/pass` |
| `check-logs` | Entry, exit, and access history | `/api/checklog` |
| `organizations` | Organization creation and directory | `/api/organization` |
| `analytics` | Organization dashboard summaries | `/api/analytics` |

Routes are mounted by `app.js`. Controllers translate HTTP input/output, services apply business rules, and repositories contain database queries. Shared middleware, configuration, email/SMS providers, and PDF utilities stay under the backend root because multiple modules use them.
