
// import { NextRequest, NextResponse } from "next/server";
// import path from "path";
// import fs from "fs/promises";

// export async function POST(req: NextRequest) {
//   try {
//     const formData = await req.formData();
//     const file = formData.get("file") as File | null;
//     // 🎯 Dynamically read which folder targeting ('canvas' or 'references')
//     const targetFolder = (formData.get("folder") as string) || "canvas";

//     if (!file) {
//       return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
//     }

//     const bytes = await file.arrayBuffer();
//     const buffer = Buffer.from(bytes);

//     // 1. Assign dynamic layout configuration paths based on feature folder target
//     const relativeFolder = targetFolder === "references" ? "references" : "canvas";
//     const filePrefix = targetFolder === "references" ? "r_" : "c_";

//     const uploadDir = path.join(process.cwd(), "public", "uploads", relativeFolder);

//     // 2. Ensure targeted directory structure exists safely on the disk
//     await fs.mkdir(uploadDir, { recursive: true });

//     // 3. Create unique filename layout string with respective prefix identifiers
//     const fileExtension = path.extname(file.name);
//     const uniqueFileName = `${filePrefix}${`${Date.now()}_${Math.random().toString(36).substr(2, 5)}`}${fileExtension}`;
//     const absoluteFilePath = path.join(uploadDir, uniqueFileName);

//     // 4. Physically write binary buffer stream onto computer folder
//     await fs.writeFile(absoluteFilePath, buffer);

//     // 5. Return the "Feature-Relative" location back to client components
//     const databaseSavedPath = `${relativeFolder}/${uniqueFileName}`;

//     return NextResponse.json({ success: true, imagePath: databaseSavedPath });
//   } catch (error) {
//     console.error("Upload API Error:", error);
//     return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
//   }
// }

import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    // 🎯 Dynamically read which folder targeting ('canvas' or 'references')
    const targetFolder = (formData.get("folder") as string) || "canvas";

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 1. Assign dynamic layout configuration paths based on feature folder target
    const relativeFolder = targetFolder === "references" ? "references" : "canvas";
    const filePrefix = targetFolder === "references" ? "r_" : "c_";

    const uploadDir = path.join(process.cwd(), "public", "uploads", relativeFolder);

    // 2. Ensure targeted directory structure exists safely on the disk
    await fs.mkdir(uploadDir, { recursive: true });

    // 3. Create unique filename layout string with respective prefix identifiers
    const fileExtension = path.extname(file.name);
    const uniqueFileName = `${filePrefix}${Date.now()}_${Math.random().toString(36).substring(2, 7)}${fileExtension}`;
    const absoluteFilePath = path.join(uploadDir, uniqueFileName);

    // 4. Physically write binary buffer stream onto computer folder
    await fs.writeFile(absoluteFilePath, buffer);

    // 5. 🎯 FIX: Return clean web-facing relative URL path strings
    // This perfectly satisfies `/uploads/canvas/...` extracted via your PUT route regex!
    const databaseSavedPath = `/uploads/${relativeFolder}/${uniqueFileName}`;

    return NextResponse.json({ success: true, imagePath: databaseSavedPath });
  } catch (error) {
    console.error("Upload API Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}