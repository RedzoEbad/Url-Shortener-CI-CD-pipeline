const mongoose = require("mongoose");
require("dotenv").config();

// const DB_URL = 'mongodb://localhost:27017/urlshortener';

const connect = () => {
    console.log("MonogDB connected on port " + process.env.DB_URL);
    return mongoose.connect(process.env.DB_URL);
};

module.exports = connect;