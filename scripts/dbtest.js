require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');

(async () => {
    let t = Date.now();
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('connect:', Date.now() - t, 'ms');

    t = Date.now();
    await mongoose.connection.db.admin().ping();
    console.log('ping:  ', Date.now() - t, 'ms');

    t = Date.now();
    await mongoose.connection.db.collection('videos').find({}).toArray();
    console.log('query: ', Date.now() - t, 'ms');

    await mongoose.disconnect();
})();