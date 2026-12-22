//loginservice.tsx
interface LoginForm {
    email: string;
    password: string;
}
// A function to send the login request to the server
const logIn = async (formData: LoginForm): Promise<Response> => {
    const requestOptions: RequestInit = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
    };
    const response = await fetch("/api/login", requestOptions);
    const data = await response.json();

    if (data.status === "success") {
        const token = data.data.user_token;
        const user = data.data.user;

        // Store the token and user data (e.g., in localStorage or state management)
        localStorage.setItem("token", JSON.stringify(token));
        localStorage.setItem("user", JSON.stringify(user));
    }
    return response;
};

// A function to log out the user
const logOut = (): void => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
};
export default logOut;
// Export the functions
export { logIn };
