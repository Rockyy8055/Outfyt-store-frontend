declare module 'expo-sms-retriever' {
  export type Subscription = {
    remove: () => void;
  };

  export type MessageEventPayload = {
    message: string;
    otp?: string;
  };

  export function getHash(): Promise<string>;
  export function start(): Promise<boolean>;
  export function stop(): Promise<boolean>;
  export function addListener(listener: (event: MessageEventPayload) => void): Subscription;
  export function removeListener(): void;
}
