# 08 - Child Safety and Privacy

## Safety Principles (COPPA / GDPR-K Aligned)
1. **Parent-Controlled Access**: Only parents can configure child profiles and view aggregate diagnostic reports.
2. **Zero PII Leakage**:
   - No real names, phone numbers, or addresses are collected.
   - Demo profiles use fictional sample names (e.g., "Aarav", "Sara").
3. **No Voice / Face / Biometric Collection**:
   - V1 strictly avoids child voice recording, camera access, or photo uploads.
4. **Local Data Processing**:
   - All session logs are stored locally on the user's machine (`SQLite`).
   - If local Ollama is used, prompt processing occurs 100% on-device with zero external transmission.
5. **No Public Features**:
   - No public profiles, leaderboards, chatrooms, or unrestricted web links.
6. **Data Deletion**:
   - Simple "Reset Learning History" button available in Parent Settings.
