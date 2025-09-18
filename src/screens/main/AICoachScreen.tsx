import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

const AICoachScreen: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Hello! I'm your AI fitness coach. How can I help you today? I can provide workout recommendations, form tips, nutrition advice, and help you stay motivated!",
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    loadConversationHistory();
  }, []);

  const loadConversationHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from('ai_coach_conversations')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true })
          .limit(50);

        if (error) throw error;

        if (data && data.length > 0) {
          const formattedMessages = data.map(msg => ({
            id: msg.id,
            text: msg.message_type === 'user' ? msg.message : msg.response || msg.message,
            isUser: msg.message_type === 'user',
            timestamp: new Date(msg.created_at),
          }));
          setMessages([messages[0], ...formattedMessages]);
        }
      }
    } catch (error) {
      console.error('Error loading conversation history:', error);
    }
  };

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    // Save user message to database
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('ai_coach_conversations')
          .insert({
            user_id: user.id,
            message: inputText,
            message_type: 'user',
          });
      }
    } catch (error) {
      console.error('Error saving message:', error);
    }

    // Simulate AI response
    setTimeout(() => {
      const aiResponse = generateAIResponse(inputText);
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: aiResponse,
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, aiMessage]);
      setIsTyping(false);

      // Save AI response to database
      saveAIResponse(aiResponse);
    }, 1500);
  };

  const saveAIResponse = async (response: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('ai_coach_conversations')
          .insert({
            user_id: user.id,
            message: response,
            response: response,
            message_type: 'assistant',
          });
      }
    } catch (error) {
      console.error('Error saving AI response:', error);
    }
  };

  const generateAIResponse = (userInput: string): string => {
    const input = userInput.toLowerCase();
    
    if (input.includes('workout') || input.includes('exercise')) {
      return "Based on your fitness level, I recommend starting with a mix of cardio and strength training. Try 30 minutes of moderate cardio 3 times a week, combined with 2 days of full-body strength training. Remember to warm up before and cool down after each session!";
    } else if (input.includes('diet') || input.includes('nutrition') || input.includes('food')) {
      return "For optimal results, focus on a balanced diet with plenty of protein, complex carbohydrates, and healthy fats. Aim for 0.8-1g of protein per pound of body weight, stay hydrated with at least 8 glasses of water daily, and don't forget your vegetables!";
    } else if (input.includes('motivation') || input.includes('tired') || input.includes("can't")) {
      return "Remember, every small step counts! Consistency is more important than perfection. Start with just 10 minutes if you need to, and gradually build up. You're stronger than you think, and I believe in you! 💪";
    } else if (input.includes('form') || input.includes('technique')) {
      return "Proper form is crucial for preventing injuries and maximizing results. Focus on controlled movements, maintain a neutral spine, and don't rush through exercises. Consider recording yourself or working with a trainer initially to perfect your technique.";
    } else if (input.includes('rest') || input.includes('recovery')) {
      return "Rest days are just as important as workout days! Aim for 7-9 hours of sleep, incorporate active recovery like light walking or stretching, and listen to your body. Proper recovery prevents burnout and reduces injury risk.";
    } else {
      return "That's a great question! Based on what you've shared, I'd recommend focusing on consistency and gradual progression. Would you like specific advice on workouts, nutrition, or recovery strategies?";
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
        
        <View style={styles.header}>
          <Icon name="robot" size={30} color="#4ECDC4" />
          <Text style={styles.headerTitle}>AI Fitness Coach</Text>
        </View>

        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}>
          
          {messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.messageRow,
                message.isUser ? styles.userMessageRow : styles.aiMessageRow,
              ]}>
              {!message.isUser && (
                <View style={styles.avatarContainer}>
                  <Icon name="robot" size={24} color="#4ECDC4" />
                </View>
              )}
              <View
                style={[
                  styles.messageBubble,
                  message.isUser ? styles.userMessage : styles.aiMessage,
                ]}>
                <Text style={[
                  styles.messageText,
                  message.isUser ? styles.userMessageText : styles.aiMessageText,
                ]}>
                  {message.text}
                </Text>
                <Text style={styles.timestamp}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
              {message.isUser && (
                <View style={styles.avatarContainer}>
                  <Icon name="account" size={24} color="#666" />
                </View>
              )}
            </View>
          ))}
          
          {isTyping && (
            <View style={[styles.messageRow, styles.aiMessageRow]}>
              <View style={styles.avatarContainer}>
                <Icon name="robot" size={24} color="#4ECDC4" />
              </View>
              <View style={[styles.messageBubble, styles.aiMessage]}>
                <ActivityIndicator size="small" color="#666" />
              </View>
            </View>
          )}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Ask your AI coach..."
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
            onPress={sendMessage}
            disabled={!inputText.trim() || isTyping}>
            <Icon name="send" size={24} color={inputText.trim() ? '#fff' : '#ccc'} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 10,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 20,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  userMessageRow: {
    justifyContent: 'flex-end',
  },
  aiMessageRow: {
    justifyContent: 'flex-start',
  },
  avatarContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
  messageBubble: {
    maxWidth: '70%',
    padding: 12,
    borderRadius: 18,
  },
  userMessage: {
    backgroundColor: '#4ECDC4',
  },
  aiMessage: {
    backgroundColor: '#fff',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  userMessageText: {
    color: '#fff',
  },
  aiMessageText: {
    color: '#333',
  },
  timestamp: {
    fontSize: 11,
    marginTop: 4,
    opacity: 0.7,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 16,
    maxHeight: 100,
    marginRight: 10,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#4ECDC4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#ddd',
  },
});

export default AICoachScreen;