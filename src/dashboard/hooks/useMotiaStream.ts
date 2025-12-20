import { useEffect, useState } from 'react';

interface StreamMessage {
  id: string;
  channel: string;
  message: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

interface UseMotiaStreamOptions {
  streamName: string;
  channels: string[];
  baseUrl?: string;
  onMessage?: (message: StreamMessage) => void;
  onError?: (error: Error) => void;
}

/**
 * Custom hook to connect to Motia real-time streams
 * 
 * @example
 * ```tsx
 * const { messages, isConnected } = useMotiaStream({
 *   streamName: 'dashboard',
 *   channels: ['terminal', 'ai_status', 'alerts'],
 *   onMessage: (msg) => console.log('Received:', msg)
 * });
 * ```
 */
export function useMotiaStream({
  streamName,
  channels,
  baseUrl = 'http://localhost:8080',
  onMessage,
  onError,
}: UseMotiaStreamOptions) {
  const [messages, setMessages] = useState<StreamMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // Construct the stream URL
    const streamUrl = `${baseUrl}/streams/${streamName}`;
    
    // Create EventSource for Server-Sent Events
    const eventSource = new EventSource(streamUrl);

    eventSource.onopen = () => {
      console.log(`✅ Connected to Motia stream: ${streamName}`);
      setIsConnected(true);
      setError(null);
    };

    eventSource.onerror = (event) => {
      console.error(`❌ Stream error for ${streamName}:`, event);
      setIsConnected(false);
      const err = new Error(`Failed to connect to stream: ${streamName}`);
      setError(err);
      if (onError) onError(err);
    };

    // Subscribe to each channel
    channels.forEach((channel) => {
      eventSource.addEventListener(channel, (event) => {
        try {
          const data: StreamMessage = JSON.parse(event.data);
          
          // Add to messages array
          setMessages((prev) => [...prev, data]);
          
          // Call custom handler if provided
          if (onMessage) onMessage(data);
          
          console.log(`📨 [${channel}]:`, data.message);
        } catch (err) {
          console.error(`Failed to parse message from channel ${channel}:`, err);
        }
      });
    });

    // Cleanup on unmount
    return () => {
      console.log(`🔌 Disconnecting from stream: ${streamName}`);
      eventSource.close();
      setIsConnected(false);
    };
  }, [streamName, baseUrl, channels.join(',')]); // Re-connect if config changes

  return {
    messages,
    isConnected,
    error,
  };
}

/**
 * Hook specifically for the OpsGuardian dashboard stream
 */
export function useOpsGuardianStream(baseUrl: string = 'http://localhost:8080') {
  return useMotiaStream({
    streamName: 'dashboard',
    channels: ['terminal', 'ai_status', 'alerts'],
    baseUrl,
  });
}

