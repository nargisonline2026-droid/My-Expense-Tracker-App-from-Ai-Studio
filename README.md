# My Expense — Mobile & Web Ledger App

A gorgeous, feature-rich offline-first personal finance tracker with direct real-time Firebase replication and Google Drive backup options. Built using React, Tailwind CSS, TypeScript, and Capacitor for native cross-platform deployment.

---

## 📱 Importing and Running in Android Studio

Follow these precise steps to import this repository from GitHub and run it in **Android Studio**:

### Prerequisites
Before importing, make sure you have:
1. **Node.js** (v18+ recommended) and **npm** installed on your system.
2. **Android Studio** (Koala or newer recommended) with the Android SDK, Build-Tools, and Emulator configured.
3. Git installed.

---

### Step-by-Step Setup

#### 1. Clone the Repository
Clone your GitHub repository to your local computer:
```bash
git clone <your-repository-url>
cd <repository-directory-name>
```

#### 2. Install Project Dependencies
Run npm install in the project root to install all web and Capacitor dependency modules:
```bash
npm install
```

#### 3. Compile and Sync Assets (Crucial Step)
Capacitor requires the React web application bundle to be compiled into the `dist` folder before syncing with the Android native shell.
We have created a helper command to build and sync automatically:
```bash
npm run android:sync
```
*Alternatively, you can run them manually:*
```bash
npm run build
npx cap sync android
```
> ⚠️ **Important:** Never skip this step! Failing to build your assets before launching Android Studio will result in a blank viewport or build errors about missing resource directories under assets.

#### 4. Open in Android Studio
Now, you can open the Android native project folder in Android Studio. You can use our convenience script:
```bash
npm run android:open
```
*Or manually:*
1. Launch **Android Studio**.
2. Go to **File > Open...** (or select **Open File or Project** from the Welcome hub).
3. Navigate to your cloned folder directory and select the **`android`** subdirectory (specifically the `android` folder at the root, which contains the Gradle config).
4. Click **OK**.

---

### 🛠️ Working in Android Studio
- **Gradle Sync:** When you first open the `/android` folder, Android Studio will automatically perform a Gradle Sync. Allow it a few minutes to complete and index.
- **Run the Application:** Once the sync is complete, select `app` in your run configuration dropdown, choose your target physical device or emulator, and click the green **Run (Play)** button.
- **Live Sync during Development:** If you want to preview live React code changes directly inside the emulator/device, you can run:
  ```bash
  npx cap google-analytics --live-reload
  # or
  npx cap run android --live-reload --external
  ```

---

## 🔒 Firebase Integration Setup
The application is pre-configured with Firebase integration.
If you are deploying your own version, make sure to:
1. Establish a project on the [Firebase Console](https://console.firebase.google.com/).
2. Setup **Firestore Database** and **Firebase Authentication** (enable Google and Email Link sign-in).
3. Register your Android App in Firebase with Package Name `com.myexpense.app`.
4. Download the `google-services.json` file and place it inside the `/android/app` directory (this directory has a default pre-configured reference included, but replacing it with your own registers it to your dedicated database instance).
