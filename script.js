import express from "express";
import fetch from "node-fetch";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

const searchSchema = new mongoose.Schema({
  term: String,
  when: { type: Date, default: Date.now }
});
const Search = mongoose.model("Search", searchSchema);

// Image search endpoint
app.get("/api/imagesearch/:query", async (req, res) => {
  const { query } = req.params;
  const page = req.query.page || 1;

  // Save search term in DB
  await new Search({ term: query }).save();

  // Fetch from Unsplash API
  const response = await fetch(
    `https://api.unsplash.com/search/photos?page=${page}&query=${query}&client_id=${process.env.UNSPLASH_ACCESS_KEY}`
  );
  const data = await response.json();

  const results = data.results.map(img => ({
    url: img.urls.full,
    snippet: img.alt_description,
    thumbnail: img.urls.thumb,
    context: img.links.html
  }));

  res.json(results);
});

// Recent searches endpoint
app.get("/api/recent", async (req, res) => {
  const recent = await Search.find({}, { _id: 0, __v: 0 }).sort({ when: -1 }).limit(10);
  res.json(recent);
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
