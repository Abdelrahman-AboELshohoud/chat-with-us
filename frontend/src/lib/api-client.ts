import axios, { AxiosInstance, AxiosError } from "axios";

class ApiClient {
    private client: AxiosInstance;
    constructor() {
        this.client = axios.create({
            baseURL: "http://localhost:5000/api",
            headers: {
                "Content-Type": "application/json",
            },
        })


        this.client.interceptors.request.use(
            (config) => {
                const token = this.getAccessToken();

                if (token) {
                    config.headers["Authorization"] = `Bearer ${token}`
                }

                return config;
            },
            (error) => {
                return Promise.reject(error);
            }
        )

        this.client.interceptors.response.use(
            (response) => response,
            async (error: AxiosError) => {
                
            }
        )
}