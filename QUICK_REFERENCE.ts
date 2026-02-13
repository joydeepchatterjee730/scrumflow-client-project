/**
 * 🔥 QUICK REFERENCE CARD
 * Keep this handy while testing
 */

export const QUICK_REFERENCE = `

╔════════════════════════════════════════════════════════════════╗
║         GOOGLE LOGIN - QUICK REFERENCE CARD                   ║
╚════════════════════════════════════════════════════════════════╝

ARCHITECTURE
============
AuthContext (localStorage) → SignIn (Google) → SelectRole → RoleHome
                    ↓
            setUser() + localStorage.setItem()

KEY FILES
=========
✅ src/contexts/AuthContext.tsx      - Exports signInWithGoogle
✅ src/pages/SignIn.tsx               - Calls signInWithGoogle
✅ src/pages/SelectRole.tsx           - Role selection for new users
✅ src/App.tsx                        - /select-role route
✅ src/pages/RoleHome.tsx             - Routes based on role

LOCALSTORAGE SCHEMA
===================
localStorage["scrumflow_session"] = "user_1707858000000"
localStorage["scrumflow_users"] = [
  {
    id: "user_1707858000000",
    email: "user@google.com",
    role: "developer",  // "scrum_master", "product_owner", "freelancer", "admin"
    ... (other fields)
  }
]

QUICK TEST
==========
1. npm run dev
2. Go to /signin
3. Click "Sign in with Google"
4. Check localStorage:
   - scrumflow_session should have user ID
   - scrumflow_users should have user array
5. Should see /select-role
6. Select role → should redirect to /
7. Should see correct dashboard

ROLE → DASHBOARD MAPPING
========================
developer     → Board
product_owner → Backlog
scrum_master  → Dashboard
freelancer    → Board
admin         → Dashboard

EXACT ROLE STRINGS (case-sensitive!)
====================================
"developer"       ✅ Correct
"DEVELOPER"       ❌ Wrong
"Developer"       ❌ Wrong

"product_owner"   ✅ Correct
"ProductOwner"    ❌ Wrong
"PRODUCT_OWNER"   ❌ Wrong

"scrum_master"    ✅ Correct
"ScrumMaster"     ❌ Wrong
"SCRUM_MASTER"    ❌ Wrong

"freelancer"      ✅ Correct
"FREELANCER"      ❌ Wrong

"admin"           ✅ Correct
"ADMIN"           ❌ Wrong

FLOW CHART
==========

User at /signin
      ↓
Clicks "Sign in with Google"
      ↓
Google returns JWT
      ↓
SignIn decodes JWT
      ↓
Calls signInWithGoogle({name, email, picture})
      ↓
AuthContext checks: email exists?
      ├─ YES → Return {created: false}
      │         → navigate("/")
      │         → RoleHome shows dashboard
      │
      └─ NO  → Create user with role="developer"
               Save to localStorage
               Return {created: true}
               → navigate("/select-role")
               → User selects role
               → updateProfile({role: selected})
               → navigate("/")
               → RoleHome shows dashboard

DEBUGGING
=========
In browser console:

// Check if signInWithGoogle exists
const { signInWithGoogle } = useAuth();
console.log(typeof signInWithGoogle);  // Should be "function"

// Check localStorage
console.log(localStorage.getItem("scrumflow_session"));
console.log(localStorage.getItem("scrumflow_users"));

// Check React state
// Open React DevTools → <AuthProvider /> → value → user

COMMON ERRORS
=============

❌ "signInWithGoogle is not a function"
   → Check: Is signInWithGoogle in AuthContext.Provider value?

❌ "Not redirecting after Google login"
   → Check: Does SignIn.tsx have navigate() in GoogleLogin onSuccess?

❌ "localStorage empty"
   → Check: Does signInWithGoogle call localStorage.setItem()?

❌ "Wrong dashboard appears"
   → Check: Is user.role saved correctly?
   → Check: Does RoleHome switch match exact role strings?

❌ "Vite crashes"
   → Check: Is onSuccess async? (Should NOT be!)
   → Make it synchronous

QUICK FIXES
===========

If signInWithGoogle not found:
1. Add to AuthContext.tsx ~line 168:
   signInWithGoogle,  // ← In context provider value

If redirect not working:
1. Add to SignIn.tsx in GoogleLogin onSuccess:
   if (res.created) navigate("/select-role");
   else navigate("/");

If localStorage not saving:
1. Verify this in signInWithGoogle:
   const updated = [...users, newUser];
   saveUsers(updated);  // ← This line needed
   localStorage.setItem(SESSION_KEY, newUser.id);  // ← This too

If wrong dashboard:
1. Check user.role in browser console:
   const { user } = useAuth();
   console.log(user?.role);  // Should be exact: "developer", etc

2. Verify RoleHome.tsx has exact role strings in switch

FAST VALIDATION
===============
Complete this in < 5 minutes to verify everything works:

[ ] 1. npm run dev (no errors)
[ ] 2. Navigate to /signin
[ ] 3. Click Google login
[ ] 4. Select account
[ ] 5. Check localStorage in DevTools
      - app → localStorage → scrumflow_session: exists? ✅
      - app → localStorage → scrumflow_users: array? ✅
[ ] 6. See /select-role page? ✅
[ ] 7. Select role
[ ] 8. Redirected to /? ✅
[ ] 9. See correct dashboard? ✅
[ ] 10. Refresh page - still logged in? ✅

If all ✅, you're DONE! 🎉

PRODUCTION CHECKLIST
====================
[ ] All 5 tests above pass
[ ] npm run build succeeds
[ ] No TypeScript errors
[ ] No console errors
[ ] Session persists on refresh
[ ] Can't access /signin when logged in
[ ] Can't access / when logged out
[ ] All 5 roles show correct dashboard
[ ] Sign out works
[ ] Google login works multiple times

CONTACT
=======
Check these files if you get stuck:
1. EXACT_ERROR_FIXES.ts → Error-specific solutions
2. PRODUCTION_READY_GUIDE.ts → Complete flow explanation
3. MASTER_CHECKLIST.ts → Full verification tests
`;

export const BROWSER_CONSOLE_COMMANDS = `
Paste these in browser DevTools console to test:

TEST 1: Check if signInWithGoogle is exported
─────────────────────────────────────────────
// This will error if signInWithGoogle is not exported
const { signInWithGoogle, user } = useAuth();
if (typeof signInWithGoogle === 'function') {
  console.log('✅ signInWithGoogle is exported!');
} else {
  console.log('❌ signInWithGoogle is NOT a function');
}

TEST 2: Check localStorage
──────────────────────────
const session = localStorage.getItem('scrumflow_session');
const users = JSON.parse(localStorage.getItem('scrumflow_users'));
console.log('Session:', session);
console.log('Users:', users);

TEST 3: Check React auth state
──────────────────────────────
const { user, isAuthenticated } = useAuth();
console.log('Is Authenticated:', isAuthenticated);
console.log('User:', user);
console.log('User Role:', user?.role);

TEST 4: Create test user manually
─────────────────────────────────
const testUser = {
  id: 'test_' + Date.now(),
  fullName: 'Test User',
  email: 'test@example.com',
  phone: '',
  countryCode: '',
  address: '',
  role: 'developer',
  skills: [],
  yearsOfExperience: 0,
  githubUrl: '',
  portfolioUrl: '',
  availability: 'open',
  profilePicture: '',
  isPublic: true,
  hourlyRate: 0,
  bio: '',
  services: [],
  createdAt: new Date().toISOString()
};

localStorage.setItem('scrumflow_users', JSON.stringify([testUser]));
localStorage.setItem('scrumflow_session', testUser.id);
window.location.reload();
// Should be logged in as developer

TEST 5: Clear everything (for fresh start)
──────────────────────────────────────────
localStorage.clear();
sessionStorage.clear();
window.location.reload();
// All data cleared, you're logged out
`;

export const ROLE_QUICK_TEST = `
Copy & paste this after creating users with different roles:

// Test role → dashboard mapping
const { user } = useAuth();
const role = user?.role;

const dashboards = {
  'developer': 'Board',
  'freelancer': 'Board',
  'product_owner': 'Backlog',
  'scrum_master': 'Dashboard',
  'admin': 'Dashboard'
};

console.log(\`Your role: \${role}\`);
console.log(\`Expected dashboard: \${dashboards[role]}\`);
console.log(\`You should see: <\${dashboards[role]} />\`);

// Navigate to each role and check page title
// Example: If developer, page should say "Board" or show task board
`;

export {};
