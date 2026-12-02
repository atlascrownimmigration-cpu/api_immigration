// Netlify Server entry point.
// Loads the existing Express app, which calls app.listen(process.env.PORT)
// itself. Netlify sets PORT and routes incoming requests to that listener.
import '../../server.js';
