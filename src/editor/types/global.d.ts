export {};

declare global {
    interface Window {
        PageMeister?: {
            screen?: string;
            version?: string;
            pageModelVersion?: number;
            breakpoints?: string[];
            postId?: number;
            restApiBase?: string;
            restNonce?: string;
        };
    }
}