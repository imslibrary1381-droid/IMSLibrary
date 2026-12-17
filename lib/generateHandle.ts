// src/lib/generateHandle.ts
import { db } from "@/lib/db";

/**
 * Automatically generates a unique YouTube-style handle for a user
 * Example: "Muhammad Hassan" -> "@muhammadhassan"
 */
export async function generateUniqueHandle(fullName: string): Promise<string> {
  // 1. Clean the name: lowercase, remove spaces/special characters, and add '@'
  const cleanBase = "@" + fullName.toLowerCase().replace(/[^a-z0-9]/g, "");
  
  let uniqueHandle = cleanBase;
  let isUnique = false;
  let suffix = 1;

  // 2. Loop until we find a handle that does not exist in the database
  while (!isUnique) {
    // ⚠️ Note: If your model is lowercase or plural like db.users, change it here
    const existingUser = await db.users.findUnique({
      where: { username_handle: uniqueHandle }
    });

    if (!existingUser) {
      isUnique = true; 
    } else {
      uniqueHandle = `${cleanBase}${suffix}`;
      suffix++;
    }
  }

  return uniqueHandle;
}