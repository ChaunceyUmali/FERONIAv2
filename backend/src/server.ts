import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import crypto from "crypto";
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
// Inventory Endpoints
// ---------------------------------------------------------------------------
app.get("/api/inventory", async (_req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const { data, error } = await db
    .from("inventory")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.json(data || []);
});

app.post("/api/inventory", async (req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const {
    id,
    item_name,
    category,
    quantity,
    unit,
    reorder_level,
    status,
  } = req.body;

  if (!id || !item_name || !category) {
    return res.status(400).json({
      error: "id, item_name, and category are required.",
    });
  }

  const { data, error } = await db
    .from("inventory")
    .insert([
      {
        id,
        item_name,
        category,
        quantity: Number(quantity) || 0,
        unit: unit || "pcs",
        reorder_level: Number(reorder_level) || 0,
        status: status || "Available",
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

app.put("/api/inventory/:id", async (req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const { id } = req.params;
  const {
    item_name,
    category,
    quantity,
    unit,
    reorder_level,
    status,
  } = req.body;

  const updates: Record<string, unknown> = {};
  if (item_name !== undefined) updates.item_name = item_name;
  if (category !== undefined) updates.category = category;
  if (quantity !== undefined) updates.quantity = Number(quantity) || 0;
  if (unit !== undefined) updates.unit = unit;
  if (reorder_level !== undefined) updates.reorder_level = Number(reorder_level) || 0;
  if (status !== undefined) updates.status = status;

  const { data, error } = await db
    .from("inventory")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json(data);
});

app.patch("/api/inventory/:id/archive", async (req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const { id } = req.params;
  const { archived } = req.body;

  const { data, error } = await db
    .from("inventory")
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
// Users Endpoints (Keepers & Veterinarians)
// ---------------------------------------------------------------------------
function generateTemporaryPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(10);
  let token = "";
  for (let i = 0; i < 10; i++) {
    token += chars[bytes[i] % chars.length];
  }
  return `FER-${token.slice(0, 5)}-${token.slice(5)}`;
}

function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function sendTemporaryPasswordEmail(params: {
  to: string;
  firstName: string;
  lastName: string;
  role: string;
  userId: string;
  temporaryPassword: string;
}): Promise<{ sent: boolean; note: string }> {
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || "FERONIA <onboarding@resend.dev>";

  if (!resendKey) {
    console.log(
      `[DEV EMAIL] Temporary password for ${params.to} (${params.userId} - ${params.role}): ${params.temporaryPassword}`
    );
    return {
      sent: false,
      note: "RESEND_API_KEY not set in backend/.env. Temporary password generated and shown below for dev testing.",
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.to],
        subject: `Your FERONIA ${params.role} Account Credentials`,
        html: `
          <div style="font-family: Arial, sans-serif; color: #1c1917; line-height: 1.6;">
            <h2 style="color: #052e16;">Welcome to FERONIA, ${params.firstName} ${params.lastName}</h2>
            <p>Your <strong>${params.role}</strong> account has been created by the facility administrator.</p>
            <p>
              <strong>User ID:</strong> ${params.userId}<br/>
              <strong>Email:</strong> ${params.to}<br/>
              <strong>Temporary Password:</strong> <code>${params.temporaryPassword}</code>
            </p>
            <p>Please sign in and change your temporary password as soon as possible.</p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      return {
        sent: false,
        note: `Email provider returned ${response.status}: ${errBody}`,
      };
    }

    return {
      sent: true,
      note: `Temporary password sent to ${params.to}.`,
    };
  } catch (err) {
    return {
      sent: false,
      note: err instanceof Error ? err.message : "Failed to send email.",
    };
  }
}

const USER_PUBLIC_COLUMNS =
  "user_id, first_name, last_name, email, role, contact_number, status, must_change_password, created_at";

app.get("/api/users", async (_req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const { data, error } = await db
    .from("users")
    .select(USER_PUBLIC_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.json(data || []);
});

app.post("/api/users", async (req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const {
    user_id,
    first_name,
    last_name,
    email,
    role,
    contact_number,
  } = req.body;

  if (!user_id || !first_name || !last_name || !email || !role) {
    return res.status(400).json({
      error: "user_id, first_name, last_name, email, and role are required.",
    });
  }

  const temporaryPassword = generateTemporaryPassword();
  const hashedPassword = hashPassword(temporaryPassword);

  const { data, error } = await db
    .from("users")
    .insert([
      {
        user_id,
        first_name,
        last_name,
        email,
        password: hashedPassword,
        role,
        contact_number: contact_number || "",
        status: "Active",
        must_change_password: true,
      },
    ])
    .select(USER_PUBLIC_COLUMNS)
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  const emailResult = await sendTemporaryPasswordEmail({
    to: email,
    firstName: first_name,
    lastName: last_name,
    role,
    userId: user_id,
    temporaryPassword,
  });

  return res.status(201).json({
    user: data,
    temporaryPassword,
    emailSent: emailResult.sent,
    emailNote: emailResult.note,
  });
});

app.put("/api/users/:userId", async (req, res) => {
  const db = requireSupabase(res);
  if (!db) return;

  const { userId } = req.params;
  const {
    first_name,
    last_name,
    email,
    role,
    contact_number,
    status,
    regenerate_temp_password,
  } = req.body;

  const updates: Record<string, unknown> = {};
  if (first_name !== undefined) updates.first_name = first_name;
  if (last_name !== undefined) updates.last_name = last_name;
  if (email !== undefined) updates.email = email;
  if (role !== undefined) updates.role = role;
  if (contact_number !== undefined) updates.contact_number = contact_number;
  if (status !== undefined) updates.status = status;

  let temporaryPassword: string | undefined;
  if (regenerate_temp_password) {
    temporaryPassword = generateTemporaryPassword();
    updates.password = hashPassword(temporaryPassword);
    updates.must_change_password = true;
  }

  const { data, error } = await db
    .from("users")
    .update(updates)
    .eq("user_id", userId)
    .select(USER_PUBLIC_COLUMNS)
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  let emailSent: boolean | undefined;
  let emailNote: string | undefined;

  if (temporaryPassword && data) {
    const emailResult = await sendTemporaryPasswordEmail({
      to: data.email,
      firstName: data.first_name,
      lastName: data.last_name,
      role: data.role,
      userId: data.user_id,
      temporaryPassword,
    });
    emailSent = emailResult.sent;
    emailNote = emailResult.note;
  }

  return res.json({
    user: data,
    temporaryPassword,
    emailSent,
    emailNote,
  });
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
