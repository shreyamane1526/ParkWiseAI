import { initDatabase } from './schema.js';
initDatabase()
    .then(() => {
    console.log('Database initialization complete');
    process.exit(0);
})
    .catch((err) => {
    console.error('Database initialization failed:', err);
    process.exit(1);
});
//# sourceMappingURL=init.js.map