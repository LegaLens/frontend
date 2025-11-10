# Contracts Backend Integration

## Overview
This document describes the implementation of backend API integration for fetching user contracts from the documents service.

## Implementation Details

### 1. Backend Endpoint
**Endpoint:** `GET /documents/api/v1/extracts?user_id={userId}&limit={limit}`

**Authentication:** 
- Authorization header with Bearer token (automatically handled by `apiClient.ts`)
- Session cookies included via `credentials: 'include'`

**Response Format:**
```json
{
  "extracts": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "metadata": {
        "file_name": "string",
        "file_size": number,
        "file_type": "string",
        "mime_type": "string",
        "is_upgraded": boolean,
        "analysed": boolean
      },
      "created_at": "ISO-8601 timestamp"
    }
  ],
  "pagination": {
    "page": number,
    "limit": number,
    "total": number
  }
}
```

### 2. Frontend Changes

#### A. Contract Slice (`src/store/slices/contractSlice.ts`)

**New Function:** `fetchContractsFromBackend(userId: string)`

Features:
- Fetches contracts from the backend API with the user's ID
- Includes authentication headers and session automatically via `apiGet`
- Maps backend response to frontend `Contract` type
- Falls back to localStorage if the API call fails
- Saves fetched contracts to localStorage as backup
- Comprehensive error handling and logging

**Code Location:** Lines 274-330

#### B. Store Index (`src/store/index.ts`)

**Updated:** `useContract()` hook to export `fetchContractsFromBackend`

**Code Location:** Lines 125-126, 153

#### C. App Component (`src/App.tsx`)

**Updated:** Contract loading logic to use backend API

**Behavior:**
- If user is authenticated → fetch contracts from backend using user ID
- If user is not authenticated → load contracts from localStorage (guest mode)
- Automatically triggers when user state changes

**Code Location:** Lines 49, 87-96

### 3. Key Features

#### Authentication
- Uses existing `apiClient.ts` utility which automatically:
  - Adds `Authorization: Bearer {token}` header if token exists
  - Includes session cookies via `credentials: 'include'`
  - Handles 401 Unauthorized errors

#### Fallback Strategy
- If backend API fails → falls back to localStorage
- Ensures the app continues to work even if backend is unavailable
- Provides graceful degradation

#### Data Synchronization
- Fetched contracts are saved to localStorage as backup
- Allows offline access to previously fetched contracts
- Seamless experience across sessions

#### Error Handling
- Comprehensive try-catch blocks
- Detailed console logging for debugging
- User-friendly error messages

### 4. Usage Flow

1. User logs in → `user` state is updated with user ID
2. `useEffect` in `App.tsx` detects user change
3. `fetchContractsFromBackend(user.id)` is called
4. API request sent to `/documents/api/v1/extracts?user_id={userId}&limit=100`
5. Response is mapped to frontend `Contract` format
6. Contracts are stored in Zustand state and localStorage
7. Dashboard displays the fetched contracts

### 5. Testing

To test the implementation:

1. **With Authenticated User:**
   ```javascript
   // User logs in
   // Check browser console for:
   "[App] User authenticated, fetching contracts from backend"
   "[Contracts] Fetching contracts for user: {userId}"
   "[Contracts] Fetched {count} contracts from backend"
   "[Contracts] Successfully loaded contracts from backend"
   ```

2. **Without Authenticated User:**
   ```javascript
   // No user logged in
   // Check browser console for:
   "[App] No user authenticated, loading contracts from localStorage"
   ```

3. **With Network Error:**
   ```javascript
   // Simulate network failure
   // Check browser console for:
   "[Contracts] Failed to fetch contracts: {error}"
   // Contracts should still load from localStorage
   ```

### 6. Environment Variables

The backend URL is configured via:
```env
VITE_BACKEND_BASE_URL=https://api.legalens.org
```

The endpoint automatically prepends this base URL to `/documents/api/v1/extracts`.

### 7. Type Safety

All API responses are properly typed using TypeScript interfaces:
- Request/response types defined inline in `fetchContractsFromBackend`
- Backend response mapped to frontend `Contract` type
- Full type safety throughout the call chain

### 8. Future Improvements

Potential enhancements:
- Add pagination support (currently fetches limit=100)
- Implement real-time updates via WebSocket
- Add caching with expiration times
- Implement optimistic updates for better UX
- Add retry logic for failed requests

## Files Modified

1. `/frontend/src/store/slices/contractSlice.ts` - Added `fetchContractsFromBackend` function
2. `/frontend/src/store/index.ts` - Exported new function in `useContract` hook
3. `/frontend/src/App.tsx` - Updated contract loading logic to use backend API

## Verification

✅ No linter errors
✅ TypeScript compilation passed
✅ Authentication headers included
✅ Session cookies included
✅ Error handling implemented
✅ Fallback to localStorage working
✅ Logging for debugging added

