import { useRouter } from 'expo-router';
import { ArrowLeft, Send, Sparkles } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { answer } from '../services/menuAssistant';
const INITIAL_MESSAGES = [
    { id: '1', text: "Merhaba! 🐝 “250 TL altı”, “En ucuz wrap” veya bir ürün adı yaz. Menüden birlikte seçelim.", sender: 'bot' }
];

export default function AIChatScreen() {
    const router = useRouter();
    const [messages, setMessages] = useState(INITIAL_MESSAGES);
    const [inputText, setInputText] = useState("");
    const sequence = useRef(1);
    const flatListRef = useRef<FlatList>(null);

    const sendMessage = () => {
        const question = inputText.trim();
        if (!question) return;
        const userMsg = { id: String(++sequence.current), text: question, sender: 'user' };
        const reply = { id: String(++sequence.current), text: answer(question), sender: 'bot' };
        setMessages(prev => [...prev, userMsg, reply]);
        setInputText('');
    };

    const renderItem = ({ item }: { item: any }) => {
        const isBot = item.sender === 'bot';
        return (
            <View style={[styles.msgRow, isBot ? styles.msgRowBot : styles.msgRowUser]}>
                {isBot && (
                    <View style={styles.botAvatar}>
                        <Sparkles size={16} color="#ECF39E" />
                    </View>
                )}
                <View style={[styles.bubble, isBot ? styles.bubbleBot : styles.bubbleUser]}>
                    <Text style={[styles.msgText, isBot ? styles.msgTextBot : styles.msgTextUser]}>{item.text}</Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#F7F9F4" />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeft size={24} color="#132A13" />
                </TouchableOpacity>
                <View>
                    <Text style={styles.headerTitle}>BeeCup Asistan</Text>
                    <Text style={styles.headerSub}>Menü rehberi</Text>
                </View>
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
            >
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.list}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                />

                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder="Ürün veya kategori yaz..."
                        returnKeyType="send"
                        onSubmitEditing={sendMessage}
                        maxLength={300}
                        value={inputText}
                        onChangeText={setInputText}
                        placeholderTextColor="#999"
                    />
                    <TouchableOpacity style={[styles.sendBtn, !inputText.trim() && { backgroundColor: '#ccc' }]} onPress={sendMessage} disabled={!inputText.trim()}>
                        <Send size={20} color="#fff" />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F7F9F4' },
    header: { paddingVertical: 15, flexDirection: 'row', alignItems: 'center', gap: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee', paddingHorizontal: 20 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#132A13' },
    headerSub: { fontSize: 12, color: '#4F772D' },
    backBtn: { padding: 5 },
    list: { padding: 20 },
    msgRow: { flexDirection: 'row', marginBottom: 15, alignItems: 'flex-end', gap: 10 },
    msgRowBot: { alignSelf: 'flex-start' },
    msgRowUser: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
    botAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#132A13', justifyContent: 'center', alignItems: 'center' },
    bubble: { padding: 12, borderRadius: 20, maxWidth: '80%' },
    bubbleBot: { backgroundColor: '#fff', borderBottomLeftRadius: 4 },
    bubbleUser: { backgroundColor: '#4F772D', borderBottomRightRadius: 4 },
    msgText: { fontSize: 15, lineHeight: 22 },
    msgTextBot: { color: '#333' },
    msgTextUser: { color: '#fff' },
    inputContainer: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#eee' },
    input: { flex: 1, backgroundColor: '#F0F5ED', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 25, fontSize: 16, color: '#333', marginRight: 10 },
    sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#4F772D', justifyContent: 'center', alignItems: 'center' }
});
