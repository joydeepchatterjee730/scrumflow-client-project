/**
 * 🔥 TROUBLESHOOTING GUIDE - EXACT ERROR FIXES
 * Reference this when you encounter specific errors
 */

/**
 * ERROR 1: "signInWithGoogle is not a function"
 * ==============================================
 * 
 * SYMPTOMS:
 * - Console shows: "TypeError: signInWithGoogle is not a function"
 * - Google login button appears but clicking throws error
 * - Error happens at: const res = signInWithGoogle(...)
 * 
 * ROOT CAUSE:
 * signInWithGoogle was implemented in AuthContext but NOT exported
 * from the context provider value.
 * 
 * FIX: Verify in AuthContext.tsx line ~168:
 * 
 * ❌ WRONG:
 * return (
 *   <AuthContext.Provider value={{ 
 *     user, 
 *     isAuthenticated: !!user, 
 *     signIn, 
 *     signUp,           // ← Missing signInWithGoogle!
 *     signOut, 
 *     updateProfile, 
 *     allUsers 
 *   }}>
 * 
 * ✅ CORRECT:
 * return (
 *   <AuthContext.Provider value={{ 
 *     user, 
 *     isAuthenticated: !!user, 
 *     signIn, 
 *     signInWithGoogle,  // ← Must be here!
 *     signUp, 
 *     signOut, 
 *     updateProfile, 
 *     allUsers 
 *   }}>
 * 
 * VERIFICATION:
 * In browser console:
 * const { signInWithGoogle } = useAuth();  // Should NOT error
 * console.log(typeof signInWithGoogle);    // Should log "function"
 */

/**
 * ERROR 2: "Google login not redirecting"
 * ========================================
 * 
 * SYMPTOMS:
 * - Google login succeeds (no error)
 * - But page stays on /signin
 * - Console shows no error
 * - localStorage gets updated (you can see user is created)
 * 
 * ROOT CAUSE:
 * navigate() is not being called, OR
 * navigate() is called but ProtectedRoute doesn't rerender to check auth
 * 
 * FIX: Verify in SignIn.tsx that onSuccess calls navigate:
 * 
 * ❌ WRONG:
 * onSuccess={(credentialResponse) => {
 *   const decoded = jwtDecode(credentialResponse.credential!);
 *   signInWithGoogle({...decoded});
 *   // ← Missing navigate()!
 * }}
 * 
 * ✅ CORRECT:
 * onSuccess={(credentialResponse) => {
 *   const decoded = jwtDecode(credentialResponse.credential!);
 *   const res = signInWithGoogle({
 *     fullName: decoded.name,
 *     email: decoded.email,
 *     profilePicture: decoded.picture
 *   });
 *   
 *   // ← Must call navigate!
 *   if (res.created) {
 *     navigate("/select-role");
 *   } else {
 *     navigate("/");
 *   }
 * }}
 * 
 * DEBUGGING:
 * Add console logs to verify flow:
 * 
 * onSuccess={(credentialResponse) => {
 *   console.log("1. onSuccess called");  // Check if this logs
 *   const decoded = jwtDecode(credentialResponse.credential!);
 *   const res = signInWithGoogle({...});
 *   console.log("2. signInWithGoogle returned:", res);  // Check result
 *   
 *   if (res.created) {
 *     console.log("3. Navigating to /select-role");
 *     navigate("/select-role");
 *   } else {
 *     console.log("3. Navigating to /");
 *     navigate("/");
 *   }
 * }}
 * 
 * If logs appear but navigation doesn't happen:
 * - Check that react-router navigate is imported
 * - Check that SignIn is wrapped in Router
 */

/**
 * ERROR 3: "localStorage session not updating"
 * =============================================
 * 
 * SYMPTOMS:
 * - User created successfully
 * - But localStorage["scrumflow_session"] is empty or wrong
 * - After refresh, user is logged out
 * - isAuthenticated stays false
 * 
 * ROOT CAUSE:
 * localStorage.setItem() is called AFTER setUser(),
 * OR setUser() happens but localStorage check fails
 * 
 * FIX: Verify in AuthContext.tsx signInWithGoogle function:
 * 
 * ❌ WRONG:
 * setUser(newUser);
 * // ← Missing localStorage!
 * return { success: true, created: true, user: newUser };
 * 
 * ✅ CORRECT:
 * setUser(newUser);          // ← React state
 * localStorage.setItem(SESSION_KEY, newUser.id);  // ← Browser storage
 * return { success: true, created: true, user: newUser };
 * 
 * DEBUGGING:
 * After Google login succeeds:
 * 
 * console.log("Session:", localStorage.getItem("scrumflow_session"));
 * // Should show: "user_1707858..."
 * 
 * console.log("All users:", localStorage.getItem("scrumflow_users"));
 * // Should show: [{...user object...}]
 * 
 * If Session is empty:
 * - setUser() happened but localStorage call didn't
 * - Check that localStorage isn't disabled
 * - Check for errors in browser console
 * 
 * VERIFY CORRECT ORDER:
 * In signInWithGoogle, the order MUST be:
 * 1. Create newUser object
 * 2. const updated = [...users, newUser]
 * 3. saveUsers(updated)         // ← Save to localStorage
 * 4. setAllUsers(updated)       // ← Update React state
 * 5. setUser(newUser)           // ← Set current user
 * 6. localStorage.setItem(SESSION_KEY, newUser.id)  // ← Session
 * 7. return { success, created, user }
 */

/**
 * ERROR 4: "Role-based routing not triggering"
 * =============================================
 * 
 * SYMPTOMS:
 * - User logged in successfully
 * - Navigated to / (RoleHome)
 * - But wrong dashboard appears
 * - E.g., Developer sees Dashboard instead of Board
 * 
 * ROOT CAUSE:
 * user.role is not being read correctly, OR
 * RoleHome switch statement doesn't match role values
 * 
 * FIX: Verify role strings match EXACTLY:
 * 
 * Valid roles (case-sensitive):
 * - "scrum_master"    (NOT "SCRUM_MASTER", "ScrumMaster")
 * - "product_owner"   (NOT "PRODUCT_OWNER", "ProductOwner")
 * - "developer"       (NOT "DEVELOPER", "Developer")
 * - "freelancer"      (NOT "FREELANCER", "Freelancer")
 * - "admin"           (NOT "ADMIN", "Admin")
 * 
 * In RoleHome.tsx:
 * 
 * ❌ WRONG:
 * switch (user?.role) {
 *   case "Developer":      // ← Capital D, WRONG!
 *     return <Board />;
 *   case "developer":      // ← lowercase d, correct
 *     return <Board />;
 * }
 * 
 * ✅ CORRECT:
 * switch (user?.role) {
 *   case "scrum_master":
 *   case "admin":
 *     return <Dashboard />;
 *   case "product_owner":
 *     return <Backlog />;
 *   case "developer":
 *   case "freelancer":
 *     return <Board />;
 *   default:
 *     return <Dashboard />;
 * }
 * 
 * DEBUGGING:
 * Add console log to RoleHome:
 * 
 * export default function RoleHome() {
 *   const { user } = useAuth();
 *   console.log("RoleHome - user.role:", user?.role);  // ← Check value
 *   console.log("RoleHome - user:", user);             // ← Check whole object
 *   
 *   switch (user?.role) {
 *     // ...
 *   }
 * }
 * 
 * The console should show exact role string like "developer"
 * If it shows undefined or null:
 * - User not loaded from AuthProvider
 * - Check that ProtectedRoute allowed user in
 * - Check that PublicRoute didn't redirect
 */

/**
 * ERROR 5: "Vite crash after login"
 * ==================================
 * 
 * SYMPTOMS:
 * - Google login works
 * - Redirect happens
 * - But Vite dev server crashes
 * - Error: "Cannot set property X of null"
 * 
 * ROOT CAUSE:
 * Usually HMR (Hot Module Reload) issue with state updates
 * during navigation, OR async operation on unmounted component
 * 
 * FIX: Ensure all operations are SYNCHRONOUS:
 * 
 * ❌ WRONG (causes crash):
 * onSuccess={async (credentialResponse) => {
 *   const res = signInWithGoogle(...);  // Not awaited
 *   navigate("/select-role");           // Navigation happens before async complete
 * }}
 * 
 * ✅ CORRECT (all sync):
 * onSuccess={(credentialResponse) => {
 *   try {
 *     const decoded = jwtDecode(credentialResponse.credential!);
 *     
 *     // All synchronous operations
 *     const res = signInWithGoogle({
 *       fullName: decoded.name,
 *       email: decoded.email,
 *       profilePicture: decoded.picture
 *     });
 *     
 *     // Navigate synchronously
 *     if (res.created) {
 *       navigate("/select-role");
 *     } else {
 *       navigate("/");
 *     }
 *   } catch (err) {
 *     console.error("Error:", err);
 *   }
 * }}
 * 
 * PREVENT HMR ISSUES:
 * - Don't use async/await in handlers
 * - Don't fetch from backend
 * - All state updates happen in AuthContext (synchronously)
 * - Navigation happens immediately after signInWithGoogle returns
 * 
 * DEBUGGING:
 * If crash happens:
 * 1. Check browser console for full error
 * 2. Check Vite server console for error message
 * 3. Look for "Cannot set property" or "Cannot read property"
 * 4. Usually means trying to setState on unmounted component
 * 
 * SOLUTION:
 * - Remove any async/await from handlers
 * - Ensure navigate() happens immediately
 * - Call signInWithGoogle synchronously
 */

/**
 * ERROR 6: "User not logged in after page refresh"
 * ==================================================
 * 
 * SYMPTOMS:
 * - Login works fine
 * - User created and session set
 * - But press F5 (refresh)
 * - User is logged out
 * - localStorage still has data
 * 
 * ROOT CAUSE:
 * AuthProvider.useState initializer doesn't load session from localStorage
 * 
 * FIX: AuthProvider must initialize user from session:
 * 
 * ✅ CORRECT:
 * const [user, setUser] = useState<UserProfile | null>(() => {
 *   try {
 *     const sessionId = localStorage.getItem(SESSION_KEY);
 *     if (!sessionId) return null;
 *     const users = loadUsers();
 *     return users.find(u => u.id === sessionId) || null;
 *   } catch { 
 *     return null; 
 *   }
 * });
 * 
 * DEBUGGING:
 * After refresh, check:
 * console.log("Session ID:", localStorage.getItem("scrumflow_session"));
 * // Should show user ID
 * 
 * Open React DevTools → AuthProvider → value → user
 * // Should show user object (not null)
 */

/**
 * ERROR 7: "ProtectedRoute not working after login"
 * ===================================================
 * 
 * SYMPTOMS:
 * - User logges in
 * - navigate("/") called
 * - But redirects back to /landing
 * - ProtectedRoute says: isAuthenticated = false
 * 
 * ROOT CAUSE:
 * ProtectedRoute checks isAuthenticated BEFORE setUser() state updates
 * 
 * FIX: Ensure setUser() is called BEFORE navigate():
 * 
 * In AuthContext.signInWithGoogle:
 * setUser(newUser);  // ← MUST happen before navigate
 * localStorage.setItem(SESSION_KEY, newUser.id);
 * return { success: true, created: true, user: newUser };
 * 
 * In SignIn.tsx:
 * const res = signInWithGoogle(...);
 * // At this point, React state is updated
 * navigate("/");  // Now ProtectedRoute will see isAuthenticated=true
 * 
 * DEBUGGING:
 * Add console logs:
 * 
 * In signInWithGoogle:
 * setUser(newUser);
 * console.log("User set to:", newUser);
 * 
 * In ProtectedRoute:
 * function ProtectedRoute({ children }) {
 *   const { isAuthenticated, user } = useAuth();
 *   console.log("ProtectedRoute - isAuthenticated:", isAuthenticated, "user:", user);
 *   if (!isAuthenticated) return <Navigate to="/landing" replace />;
 *   return <>{children}</>;
 * }
 * 
 * Should see: isAuthenticated=true, user=<UserProfile object>
 */

/**
 * COMPLETE DEBUGGING CHECKLIST
 * =============================
 */
export const FULL_DEBUG_CHECKLIST = `
Follow these steps if you get ANY error:

1. CLEAR ALL DATA:
   localStorage.clear();
   window.location.reload();

2. OPEN BROWSER CONSOLE:
   F12 → Console tab

3. TRY GOOGLE LOGIN:
   1. Navigate to /signin
   2. Click "Sign in with Google"
   3. Select your Google account
   
4. WATCH CONSOLE FOR LOGS:
   ❌ If you see error, note the exact message
   ✅ If you see "Google Success Triggered", good!
   
5. CHECK LOGS IN ORDER:
   - "Google Success Triggered" → onSuccess ran
   - No error → jwtDecode worked
   - SignIn console has decoded data → JWT parsing worked
   
6. CHECK LOCALSTORAGE:
   Open DevTools → Application → localStorage:
   - scrumflow_session should exist
   - scrumflow_users should have array with 1 user
   
7. CHECK REACT STATE:
   DevTools → React Components → AuthProvider:
   - value.user should be UserProfile object
   - value.isAuthenticated should be true
   
8. CHECK URL:
   Should be /select-role or /
   If still /signin → navigate() didn't work
   
9. CHECK NAVIGATION:
   If still on /signin after Google login:
   - Add: console.log("Navigating to...", path)
   - Before navigate() call
   - Check if log appears
   
10. LOOK FOR ERRORS:
    Any red error text in console?
    POST/GET failed?
    TypeError?
    → Take screenshot and share exact error text
`;

/**
 * PRODUCTION CHECKLIST BEFORE DEPLOYMENT
 * =======================================
 */
export const PRODUCTION_CHECKLIST = `
Before going live:

GOOGLE SETUP:
☐ Google Cloud Project created
☐ OAuth 2.0 credentials set up
☐ Authorized redirect URIs include your domain
☐ Google Client ID in GoogleLogin component
☐ Trust users can sign in with Google without errors

CODE:
☐ signInWithGoogle exported from AuthContext
☐ SignIn.tsx calls signInWithGoogle
☐ navigate() happens after signInWithGoogle
☐ All role strings lowercase and exact match
☐ RoleHome switches on correct roles
☐ No console errors when building: npm run build

LOCALSTORAGE:
☐ "scrumflow_session" stores user ID
☐ "scrumflow_users" stores user array
☐ Session persists across page refresh
☐ Logging out clears session

ROUTING:
☐ Unauthenticated → /landing
☐ /signin redirects authenticated users to /
☐ /signup redirects authenticated users to /
☐ /select-role only for new users
☐ Role-guarded pages block wrong roles

TESTING:
☐ New Google user → role selection → dashboard
☐ Existing Google user → direct to dashboard
☐ Each role shows correct component
☐ Sign out works
☐ Page refresh keeps user logged in
☐ Can't access protected routes when logged out

DEPLOYMENT:
☐ Environment variables set (.env.production)
☐ Build succeeds: npm run build
☐ No TypeScript errors
☐ All imports resolve
☐ prod build works locally: npm run preview
`;

export {};
