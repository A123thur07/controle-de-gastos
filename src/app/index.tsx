import { useState } from 'react';
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle } from 'react-native-svg';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';

export default function HomeScreen() {

  const [carregado, setCarregado] = useState(false);

  const [formVisible, setFormVisible] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);

  const [periodo, setPeriodo] = useState('todos');

  const [categoriaFiltro, setCategoriaFiltro] = useState('Todas');

  const [type, setType] = useState<'entrada' | 'saida'>('saida');

  const [value, setValue] = useState('');

  const [description, setDescription] = useState('');

  const [category, setCategory] = useState('Alimentação');

  const [transactions, setTransactions] = useState<
    {
      id: string;
      type: 'entrada' | 'saida';
      value: number;
      description: string;
      category: string;
      date: string;
    }[]
  >([]);

  const totalEntradas = transactions
    .filter((item) => item.type === 'entrada')
    .reduce((total, item) => total + item.value, 0);

  const totalSaidas = transactions
    .filter((item) => item.type === 'saida')
    .reduce((total, item) => total + item.value, 0);

  const saldo = totalEntradas - totalSaidas;

  const transacoesFiltradas = transactions.filter((item) => {
    const partesData = item.date.split('/');
    const dia = Number(partesData[0]);
    const mes = Number(partesData[1]);
    const ano = Number(partesData[2]);

    const dataTransacao = new Date(ano, mes - 1, dia);
    const hoje = new Date();

    const correspondeAoPeriodo =
      periodo === 'todos' ||
      (periodo === 'hoje' &&
        dia === hoje.getDate() &&
        mes === hoje.getMonth() + 1 &&
        ano === hoje.getFullYear()) ||
      (periodo === 'mes' &&
        mes === hoje.getMonth() + 1 &&
        ano === hoje.getFullYear());

    if (!correspondeAoPeriodo) return false;

    if (categoriaFiltro !== 'Todas' && item.category !== categoriaFiltro) {
      return false;
    }

    return true;
  });

  const categoriasGastos = ['Alimentação', 'Transporte', 'Lazer', 'Outros'];

  const dadosGrafico = categoriasGastos.map((categoria) => {
    const total = transacoesFiltradas
      .filter(
        (item) =>
          item.type === 'saida' &&
          item.category === categoria
      )
      .reduce((soma, item) => soma + item.value, 0);

    return {
      categoria,
      total,
    };
  });

  const coresCategorias: Record<string, string> = {
    Alimentação: '#2459A4',
    Transporte: '#15966A',
    Lazer: '#D69D5B',
    Outros: '#A78BFA',
  };

  const circunferencia = 2 * Math.PI * 70;

  const totalGastosGrafico = dadosGrafico.reduce(
    (soma, item) => soma + item.total,
    0
  );

  const formatarMoeda = (valor: number) => {
    return valor.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  };

  const editarTransacao = (item: {
    id: string;
    type: 'entrada' | 'saida';
    value: number;
    description: string;
    category: string;
    date: string;
  }) => {
    setEditingId(item.id);
    setType(item.type);
    setValue(item.value.toString());
    setDescription(item.description);
    setCategory(item.category);
    setFormVisible(true);
  };

  const salvarTransacao = () => {
    const valorNumerico = Number(value.replace(',', '.'));

    if (!description.trim() || !value.trim() ||
      !Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      alert('Preencha a descrição e informe um valor válido.');
      return;
    }

    if (editingId) {
      setTransactions((atual) =>
        atual.map((item) =>
          item.id === editingId
            ? {
              ...item,
              type,
              value: valorNumerico,
              description: description.trim(),
              category,
            }
            : item
        )
      );

      setEditingId(null);
    } else {
      const novaTransacao = {
        id: Date.now().toString(),
        type,
        value: valorNumerico,
        description: description.trim(),
        category,
        date: new Date().toLocaleDateString('pt-BR'),
      };

      setTransactions((atual) => [novaTransacao, ...atual]);
    }

    setValue('');
    setDescription('');
    setCategory('Alimentação');
    setFormVisible(false);
  };

  const confirmarExclusao = (id: string) => {
    const excluir = async () => {
      const atualizadas = transactions.filter(
        (item) => item.id !== id
      );

      setTransactions(atualizadas);

      try {
        await AsyncStorage.setItem(
          '@transacoes',
          JSON.stringify(atualizadas)
        );
      } catch (error) {
        console.log('Erro ao excluir:', error);
      }
    };

    if (Platform.OS === 'web') {
      const confirmou = window.confirm(
        'Tem certeza que deseja excluir esta movimentação?'
      );

      if (confirmou) {
        excluir();
      }
    } else {
      Alert.alert(
        'Excluir transação',
        'Tem certeza que deseja excluir esta movimentação?',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Excluir',
            style: 'destructive',
            onPress: excluir,
          },
        ]
      );
    }
  };

  useEffect(() => {
    const carregarTransacoes = async () => {
      try {
        const dados = await AsyncStorage.getItem('@transacoes');

        if (dados !== null) {
          setTransactions(JSON.parse(dados));
        }
      } catch (error) {
        console.log('Erro ao carregar transações:', error);
      } finally {
        setCarregado(true);
      }
    };

    carregarTransacoes();
  }, []);

  useEffect(() => {
    if (!carregado) return;

    const salvarDados = async () => {
      try {
        await AsyncStorage.setItem(
          '@transacoes',
          JSON.stringify(transactions)
        );
      } catch (error) {
        console.log('Erro ao salvar transações:', error);
      }
    };

    salvarDados();
  }, [transactions, carregado]);
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Controle de Gastos</Text>
      <Text style={styles.subtitle}>
        Seu dinheiro sob controle.
      </Text>

      <View style={styles.balanceCard}>
        <Text style={styles.label}>Saldo atual</Text>
        <Text style={styles.balance}>{formatarMoeda(saldo)}</Text>
      </View>

      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Entradas</Text>
          <Text style={styles.income}>{formatarMoeda(totalEntradas)}</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Saídas</Text>
          <Text style={styles.expense}>{formatarMoeda(totalSaidas)}</Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setFormVisible(!formVisible)}
      >
        <Text style={styles.addButtonText}>
          + Adicionar transação
        </Text>
      </TouchableOpacity>
      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>Gastos por categoria</Text>

        {totalGastosGrafico === 0 ? (
          <Text style={styles.chartEmpty}>
            Nenhum gasto registrado neste período.
          </Text>
        ) : (
          <View style={styles.chartContent}>
            <Svg width={180} height={180} viewBox="0 0 180 180">
              <Circle
                cx={90}
                cy={90}
                r={70}
                stroke="#E8ECF2"
                strokeWidth={22}
                fill="none"
              />

              {dadosGrafico
                .filter((item) => item.total > 0)
                .reduce(
                  (segmentos, item) => {
                    const anterior = segmentos.reduce(
                      (soma, segmento) => soma + segmento.comprimento,
                      0
                    );

                    const comprimento =
                      (item.total / totalGastosGrafico) * circunferencia;

                    segmentos.push({
                      categoria: item.categoria,
                      comprimento,
                      anterior,
                    });

                    return segmentos;
                  },
                  [] as {
                    categoria: string;
                    comprimento: number;
                    anterior: number;
                  }[]
                )
                .map((item) => (
                  <Circle
                    key={item.categoria}
                    cx={90}
                    cy={90}
                    r={70}
                    stroke={coresCategorias[item.categoria]}
                    strokeWidth={22}
                    fill="none"
                    strokeDasharray={`${item.comprimento} ${circunferencia - item.comprimento}`}
                    strokeDashoffset={-item.anterior}
                    transform="rotate(-90 90 90)"
                  />
                ))}
            </Svg>
          </View>
        )}
      </View>
      <View style={styles.historyHeader}>
        <Text style={styles.historyTitle}>
          Histórico de movimentações
        </Text>
      </View>
      <View style={styles.filtrosContainer}>
        {[
          { label: 'Todas', value: 'todos' },
          { label: 'Hoje', value: 'hoje' },
          { label: 'Este mês', value: 'mes' },
        ].map((item) => (
          <TouchableOpacity
            key={item.value}
            style={[
              styles.filtroBotao,
              periodo === item.value && styles.filtroSelecionado,
            ]}
            onPress={() => setPeriodo(item.value)}
          >
            <Text
              style={[
                styles.filtroTexto,
                periodo === item.value && styles.filtroTextoSelecionado,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.filtrosCategoria}>
        {['Todas', 'Alimentação', 'Transporte', 'Lazer', 'Outros'].map((item) => (
          <TouchableOpacity
            key={item}
            style={[
              styles.filtroCategoriaBotao,
              categoriaFiltro === item && styles.filtroCategoriaSelecionado,
            ]}
            onPress={() => setCategoriaFiltro(item)}
          >
            <Text
              style={[
                styles.filtroCategoriaTexto,
                categoriaFiltro === item && styles.filtroCategoriaTextoSelecionado,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {transacoesFiltradas.length === 0 ? (
        <View style={styles.emptyHistory}>
          <Text style={styles.emptyText}>
            Nenhuma movimentação registrada.
          </Text>
        </View>
      ) : (
        transacoesFiltradas.map((item) => (
          <View key={item.id} style={styles.transactionCard}>
            <View style={styles.transactionInfo}>
              <Text style={styles.transactionDescription}>
                {item.description}
              </Text>

              <Text style={styles.transactionCategory}>
                {item.category} • {item.date}
              </Text>
            </View>

            <Text
              style={[
                styles.transactionValue,
                item.type === 'entrada'
                  ? styles.income
                  : styles.expense,
              ]}
            >
              {item.type === 'entrada' ? '+' : '-'}
              {formatarMoeda(item.value)}
            </Text>
            <TouchableOpacity
              onPress={() => editarTransacao(item)}
              style={styles.botaoEditar}
            >
              <Text style={styles.textoEditar}>Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => confirmarExclusao(item.id)}
              style={styles.botaoExcluir}
            >
              <Text style={styles.textoExcluir}>Excluir</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
      {formVisible && (
        <View style={styles.form}>
          <Text style={styles.formTitle}>
            {editingId ? 'Editar transação' : 'Nova transação'}
          </Text>

          <View style={styles.typeContainer}>
            <TouchableOpacity
              style={[
                styles.typeButton,
                type === 'entrada' && styles.selectedIncome
              ]}
              onPress={() => setType('entrada')}
            >
              <Text>Entrada</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.typeButton,
                type === 'saida' && styles.selectedExpense
              ]}
              onPress={() => setType('saida')}
            >
              <Text>Saída</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Valor (ex: 50,00)"
            keyboardType="decimal-pad"
            value={value}
            onChangeText={setValue}
          />

          <TextInput
            style={styles.input}
            placeholder="Descrição"
            value={description}
            onChangeText={setDescription}
          />

          <Text style={styles.formLabel}>Categoria</Text>

          <View style={styles.categoryContainer}>
            {['Alimentação', 'Transporte', 'Lazer', 'Outros'].map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.categoryButton,
                  category === item && styles.selectedCategory
                ]}
                onPress={() => setCategory(item)}
              >
                <Text>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={salvarTransacao}>
            <Text style={styles.saveButtonText}>
              Salvar transação
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F6FA',
    padding: 24,
    paddingTop: 70,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#172D4A',
  },
  subtitle: {
    fontSize: 15,
    color: '#777',
    marginTop: 6,
  },
  balanceCard: {
    backgroundColor: '#172D4A',
    padding: 24,
    borderRadius: 18,
    marginTop: 35,
  },
  label: {
    color: '#D5E3F5',
    fontSize: 14,
  },
  balance: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 12,
  },
  summaryContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 16,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#777',
  },
  income: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#15966A',
    marginTop: 10,
  },
  expense: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#D94C4C',
    marginTop: 10,
  },
  addButton: {
    backgroundColor: '#2459A4',
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 25,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  form: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 18,
    marginTop: 20,
    gap: 12,
  },

  formTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#172D4A',
  },

  typeContainer: {
    flexDirection: 'row',
    gap: 10,
  },

  typeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#F0F2F5',
    alignItems: 'center',
  },

  selectedIncome: {
    backgroundColor: '#CFF3E3',
  },

  selectedExpense: {
    backgroundColor: '#FADDDD',
  },

  input: {
    backgroundColor: '#F4F6FA',
    padding: 14,
    borderRadius: 10,
    fontSize: 15,
  },

  formLabel: {
    fontWeight: 'bold',
    color: '#172D4A',
  },

  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  categoryButton: {
    backgroundColor: '#F0F2F5',
    padding: 10,
    borderRadius: 8,
  },

  selectedCategory: {
    backgroundColor: '#DCE9FA',
    borderWidth: 1,
    borderColor: '#2459A4',
  },

  saveButton: {
    backgroundColor: '#2459A4',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  historyHeader: {
    marginTop: 30,
    marginBottom: 15,
  },

  historyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#172D4A',
  },

  emptyHistory: {
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 15,
    alignItems: 'center',
  },

  emptyText: {
    color: '#888888',
    fontSize: 14,
  },

  transactionCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  transactionInfo: {
    flex: 1,
    marginRight: 10,
  },

  transactionDescription: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#172D4A',
  },

  transactionCategory: {
    fontSize: 12,
    color: '#888888',
    marginTop: 5,
  },

  transactionValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  botaoExcluir: {
    backgroundColor: '#FDECEC',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
  },

  textoExcluir: {
    color: '#D32F2F',
    fontSize: 12,
    fontWeight: 'bold',
  },

  botaoEditar: {
    backgroundColor: '#E5EFFD',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
  },

  textoEditar: {
    color: '#2459A4',
    fontSize: 12,
    fontWeight: 'bold',
  },
  filtrosContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },

  filtroBotao: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#E8ECF2',
  },

  filtroSelecionado: {
    backgroundColor: '#2459A4',
  },

  filtroTexto: {
    color: '#555',
    fontWeight: '600',
  },

  filtroTextoSelecionado: {
    color: '#FFFFFF',
  },

  filtrosCategoria: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },

  filtroCategoriaBotao: {
    backgroundColor: '#E8ECF2',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
  },

  filtroCategoriaSelecionado: {
    backgroundColor: '#DCE9FA',
    borderWidth: 1,
    borderColor: '#2459A4',
  },

  filtroCategoriaTexto: {
    color: '#555',
    fontSize: 12,
    fontWeight: '600',
  },

  filtroCategoriaTextoSelecionado: {
    color: '#2459A4',
  },

  chartCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 18,
    marginTop: 20,
    marginBottom: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },

  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#172D4A',
    alignSelf: 'flex-start',
    marginBottom: 20,
  },

  chartContent: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  chartEmpty: {
    color: '#888888',
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 25,
  },
});
