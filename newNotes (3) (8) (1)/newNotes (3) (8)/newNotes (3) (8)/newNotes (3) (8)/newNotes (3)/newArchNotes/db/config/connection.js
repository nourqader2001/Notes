const knex = require("knex");

const connection = knex({
  client: "mysql2",
  connection: {
    host: "localhost",
    user: "root",          // replace with your DB username
    password: "123456",          // replace with your DB password
    database: "new_arch", // replace with your DB name
  },
});

module.exports = connection; // export the knex instance
