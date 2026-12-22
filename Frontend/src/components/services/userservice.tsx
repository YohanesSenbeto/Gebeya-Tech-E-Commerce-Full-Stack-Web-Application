// Import from the env
//userservice.tsx


// A function to send post request to create a new User
const createUser = async (formData, loggedInUserToken: string) => {
    const requestOptions = {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-access-token": loggedInUserToken,
        },
        body: JSON.stringify(formData),
    };
    const response = await fetch("/api/signup", requestOptions);
    return response;
};

// A function to send get request to get all Users
const getAllUsers = async (token) => {
    const requestOptions = {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "x-access-token": token,
        },
    };
    const response = await fetch("/api/getAllUsers", requestOptions);
    return response;
};

// Export all the functions
const UserService = {
    createUser,
    getAllUsers,
};
export default UserService;
