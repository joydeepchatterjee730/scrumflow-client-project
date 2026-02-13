import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { GoogleOAuthProvider } from "@react-oauth/google";

createRoot(document.getElementById("root")!).render(
	<GoogleOAuthProvider clientId="253234727093-65rurs218qpksibhomnj04avt9d24cko.apps.googleusercon    npm run devtent.com">
		<App />
	</GoogleOAuthProvider>
);
