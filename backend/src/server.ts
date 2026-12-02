import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { supabase, isSupabaseConfigured } from "./lib/supabase";

dotenv.config();

const app = express();

app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
  })
);

app.use(express.json({ limit: "10mb" }));

function requireSupabase(res: express.Response) {
  if (!supabase || !isSupabaseConfigured) {
    res.status(503).json({
      error:
        "Supabase is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to backend/.env and restart the backend.",
    });
    return null;
  }
  return supabase;
}

app.get("/", (_req, res) => {
  res.json({
    message: "FERONIA Backend API is running!",
    supabaseConfigured: isSupabaseConfigured,
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, supabaseConfigured: isSupabaseConfigured });
});

// ---------------------------------------------------------------------------
// Enclosures Endpoints
// ---------------------------------------------------------------------------
app.get("/api/enclosures", async (_req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const { data: enclosures, error } = await db
    .from("enclosures")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  // Compute active occupancy counts from animals table
  const { data: animals, error: animalsError } = await db
    .from("animals")
    .select("enclosure_id")
    .eq("archived", false)
    .not("enclosure_id", "is", null);

  if (animalsError) {
    return res.status(500).json({ error: animalsError.message });
  }

  const occupancyMap: Record<string, number> = {};
  for (const row of animals || []) {
    if (row.enclosure_id) {
      occupancyMap[row.enclosure_id] = (occupancyMap[row.enclosure_id] || 0) + 1;
    }
  }

  const enriched = (enclosures || []).map((enc) => ({
    ...enc,
    occupied: occupancyMap[enc.id] || 0,
  }));

  return res.json(enriched);
});

app.post("/api/enclosures", async (req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const {
    id,
    name,
    type,
    facility,
    species,
    capacity,
    temperature,
    humidity,
    status,
  } = req.body;

  if (!id || !name || !type || !facility || !species) {
    return res.status(400).json({
      error: "id, name, type, facility, and species are required.",
    });
  }

  const { data, error } = await db
    .from("enclosures")
    .insert([
      {
        id,
        name,
        type,
        facility,
        species,
        capacity: Number(capacity) || 1,
        temperature: temperature || "",
        humidity: humidity || "",
        status: status || "Available",
      },
    ])
    .select()
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.status(201).json({ ...data, occupied: 0 });
});

app.put("/api/enclosures/:id", async (req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const { id } = req.params;
  const {
    name,
    type,
    facility,
    species,
    capacity,
    temperature,
    humidity,
    status,
  } = req.body;

  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (type !== undefined) updates.type = type;
  if (facility !== undefined) updates.facility = facility;
  if (species !== undefined) updates.species = species;
  if (capacity !== undefined) updates.capacity = Number(capacity) || 1;
  if (temperature !== undefined) updates.temperature = temperature;
  if (humidity !== undefined) updates.humidity = humidity;
  if (status !== undefined) updates.status = status;

  const { data, error } = await db
    .from("enclosures")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json(data);
});

// ---------------------------------------------------------------------------
// Animals Endpoints
// ---------------------------------------------------------------------------
app.get("/api/animals", async (_req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const { data, error } = await db
    .from("animals")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.json(data || []);
});

app.post("/api/animals", async (req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const {
    id,
    name,
    species,
    species_type,
    morph,
    gender,
    weight,
    height,
    enclosure_id,
    status,
    image_url,
  } = req.body;

  if (!id || !name || !species) {
    return res.status(400).json({
      error: "id, name, and species are required.",
    });
  }

  const { data, error } = await db
    .from("animals")
    .insert([
      {
        id,
        name,
        species,
        species_type: species_type || "Wildlife",
        morph: morph || "",
        gender: gender || "Male",
        weight: weight || "",
        height: height || "",
        enclosure_id: enclosure_id || null,
        status: "Needs Checkup",
        image_url: image_url || "",
        archived: false,
      },
    ])
    .select()
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.status(201).json(data);
});

app.put("/api/animals/:id", async (req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const { id } = req.params;
  const {
    name,
    species,
    species_type,
    morph,
    gender,
    weight,
    height,
    enclosure_id,
    image_url,
  } = req.body;

  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (species !== undefined) updates.species = species;
  if (species_type !== undefined) updates.species_type = species_type;
  if (morph !== undefined) updates.morph = morph;
  if (gender !== undefined) updates.gender = gender;
  if (weight !== undefined) updates.weight = weight;
  if (height !== undefined) updates.height = height;
  if (enclosure_id !== undefined) updates.enclosure_id = enclosure_id || null;
  if (image_url !== undefined) updates.image_url = image_url;

  const { data, error } = await db
    .from("animals")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json(data);
});

app.patch("/api/animals/:id/archive", async (req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const { id } = req.params;
  const { archived } = req.body;

  const { data, error } = await db
    .from("animals")
    .update({ archived: Boolean(archived) })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json(data);
});

// ---------------------------------------------------------------------------
// Photo Upload to Supabase Storage
// ---------------------------------------------------------------------------
app.post("/api/upload", async (req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const { fileName, base64Data, contentType } = req.body;
  if (!base64Data || !fileName) {
    return res.status(400).json({ error: "fileName and base64Data are required." });
  }

  try {
    const cleanBase64 = base64Data.includes(",")
      ? base64Data.split(",")[1]
      : base64Data;
    const buffer = Buffer.from(cleanBase64, "base64");
    const safeName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    const { error: uploadError } = await db.storage
      .from("animal-photos")
      .upload(safeName, buffer, {
        contentType: contentType || "image/jpeg",
        upsert: false,
      });

    if (uploadError) {
      return res.status(500).json({ error: uploadError.message });
    }

    const { data } = db.storage.from("animal-photos").getPublicUrl(safeName);
    return res.json({ url: data.publicUrl });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Upload failed",
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
