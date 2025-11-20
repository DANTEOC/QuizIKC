"use server";

import { initializeApp, getApp, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { UserInfo, UserProfile } from "@/lib/types";

// Initialize Firebase Admin SDK if not already done
if (!getApps().length) {
  initializeApp({
    credential: undefined, // Will use Application Default Credentials
  });
}

const db = getFirestore();

/**
 * A server-side function to find a user by email, or create a new one if not found.
 * This function runs on the server and is not subject to client-side security rules.
 * @param userInfo - The user's name and email.
 * @returns An object containing the user's ID, a flag for whether they are a new user,
 *          and their profile data.
 */
export async function findOrCreateUser(userInfo: UserInfo): Promise<{
  userId: string;
  isNewUser: boolean;
  profileData: UserProfile;
}> {
  const usersRef = db.collection("users");
  const q = usersRef.where("email", "==", userInfo.email);
  const querySnapshot = await q.get();

  if (querySnapshot.empty) {
    // User does not exist, create a new one
    const newUserProfile: UserProfile = {
      email: userInfo.email,
      nombre: userInfo.nombre,
      quizAttempts: 1,
    };
    const newUserDocRef = await usersRef.add(newUserProfile);
    return {
      userId: newUserDocRef.id,
      isNewUser: true,
      profileData: newUserProfile,
    };
  } else {
    // User exists, update their attempt count
    const userDoc = querySnapshot.docs[0];
    const newAttemptCount = (userDoc.data().quizAttempts || 0) + 1;
    await userDoc.ref.update({ quizAttempts: newAttemptCount });

    const updatedProfileData: UserProfile = {
        ...(userDoc.data() as UserProfile),
        quizAttempts: newAttemptCount,
    };

    return {
      userId: userDoc.id,
      isNewUser: false,
      profileData: updatedProfileData,
    };
  }
}
