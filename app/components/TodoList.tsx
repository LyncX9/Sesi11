import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Todo,
  addTodo,
  deleteTodo,
  getTodosByStatus,
  initDB,
  updateTodo,
} from "../services/todoService";

export default function TodoList() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [text, setText] = useState("");
  const [expectedDate, setExpectedDate] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'done' | 'undone'>('all');

  useEffect(() => {
    (async () => {
      try {
        await initDB();
        await reload();
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  async function reload() {
    const data = await getTodosByStatus(filterStatus);
    setTodos(data);
  }

  useEffect(() => {
    reload();
  }, [filterStatus]);

  async function handleAddOrUpdate() {
    if (!text.trim()) return;
    try {
      if (editingId) {
        await updateTodo(editingId, {
          text: text.trim(),
          expected_finished_at: expectedDate || undefined
        });
        setEditingId(null);
      } else {
        await addTodo(text.trim(), expectedDate || undefined);
      }
      setText("");
      setExpectedDate("");
      await reload();
    } catch (e) {
      console.error(e);
    }
  }

  async function handleToggle(item: Todo) {
    try {
      await updateTodo(item.id!, { done: item.done ? 0 : 1 });
      await reload();
    } catch (e) {
      console.error(e);
    }
  }

  function startEdit(item: Todo) {
    setEditingId(item.id ?? null);
    setText(item.text);
    setExpectedDate(item.expected_finished_at || "");
  }

  function confirmDelete(item: Todo) {
    Alert.alert("Hapus Todo", "Yakin ingin menghapus?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteTodo(item.id!);
            await reload();
          } catch (e) {
            console.error(e);
          }
        },
      },
    ]);
  }

  function formatDate(dateStr?: string) {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function renderItem({ item }: { item: Todo }) {
    return (
      <View style={styles.itemContainer}>
        <TouchableOpacity onPress={() => handleToggle(item)} style={styles.itemRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.itemText, item.done ? styles.doneText : null]}>
              {item.text}
            </Text>
            {item.expected_finished_at && (
              <Text style={styles.dateText}>
                🎯 Target: {formatDate(item.expected_finished_at)}
              </Text>
            )}
            {item.finished_at && (
              <Text style={styles.finishedDateText}>
                ✅ Selesai: {formatDate(item.finished_at)}
              </Text>
            )}
          </View>
        </TouchableOpacity>
        <View style={styles.buttonRow}>
          <Button title="Edit" onPress={() => startEdit(item)} />
          <View style={{ width: 8 }} />
          <Button color="#d9534f" title="Del" onPress={() => confirmDelete(item)} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Todo (SQLite)</Text>

      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterButton, filterStatus === 'all' && styles.filterButtonActive]}
          onPress={() => setFilterStatus('all')}
        >
          <Text style={[styles.filterText, filterStatus === 'all' && styles.filterTextActive]}>
            Semua
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filterStatus === 'undone' && styles.filterButtonActive]}
          onPress={() => setFilterStatus('undone')}
        >
          <Text style={[styles.filterText, filterStatus === 'undone' && styles.filterTextActive]}>
            Belum Selesai
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filterStatus === 'done' && styles.filterButtonActive]}
          onPress={() => setFilterStatus('done')}
        >
          <Text style={[styles.filterText, filterStatus === 'done' && styles.filterTextActive]}>
            Selesai
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputRow}>
        <TextInput
          placeholder="Tulis todo..."
          value={text}
          onChangeText={setText}
          style={styles.input}
        />
      </View>

      <View style={styles.inputRow}>
        <TextInput
          placeholder="Target tanggal (YYYY-MM-DD HH:MM)"
          value={expectedDate}
          onChangeText={setExpectedDate}
          style={styles.input}
        />
      </View>

      <Button title={editingId ? "Simpan" : "Tambah"} onPress={handleAddOrUpdate} />

      <FlatList
        data={todos}
        keyExtractor={(i) => String(i.id)}
        renderItem={renderItem}
        ListEmptyComponent={() => <Text style={{ textAlign: "center", marginTop: 20 }}>Belum ada todo.</Text>}
        style={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 20, fontWeight: "600", marginBottom: 12 },
  filterRow: {
    flexDirection: "row",
    marginBottom: 12,
    gap: 8
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
    alignItems: "center",
  },
  filterButtonActive: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
  },
  filterText: {
    fontSize: 14,
    color: "#333",
  },
  filterTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
  inputRow: { marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 8,
    borderRadius: 6
  },
  list: {
    marginTop: 12
  },
  itemContainer: {
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8
  },
  itemText: {
    fontSize: 16,
    fontWeight: "500",
  },
  doneText: {
    textDecorationLine: "line-through",
    color: "#999"
  },
  dateText: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  finishedDateText: {
    fontSize: 12,
    color: "#4CAF50",
    marginTop: 4,
    fontWeight: "500",
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
});
