import { format, subMonths, startOfMonth, endOfMonth, isSameMonth } from 'date-fns';

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  budget: number;
}

export interface FamilyMember {
  id: string;
  name: string;
  color: string;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  categoryId: string;
  memberId: string;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: '1', name: 'Alimentação', color: '#EF4444', icon: 'Utensils', budget: 1500 },
  { id: '2', name: 'Transporte', color: '#3B82F6', icon: 'Car', budget: 600 },
  { id: '3', name: 'Saúde', color: '#10B981', icon: 'HeartPulse', budget: 400 },
  { id: '4', name: 'Educação', color: '#8B5CF6', icon: 'GraduationCap', budget: 1000 },
  { id: '5', name: 'Lazer', color: '#F59E0B', icon: 'Gamepad2', budget: 500 },
  { id: '6', name: 'Contas Fixas', color: '#6366F1', icon: 'Home', budget: 2000 },
  { id: '7', name: 'Outros', color: '#94A3B8', icon: 'MoreHorizontal', budget: 300 },
];

export const DEFAULT_MEMBERS: FamilyMember[] = [
  { id: 'm1', name: 'Pai', color: '#3B82F6' },
  { id: 'm2', name: 'Mãe', color: '#EC4899' },
  { id: 'm3', name: 'Filho', color: '#10B981' },
  { id: 'm4', name: 'Filha', color: '#F59E0B' },
];

const generateMockData = () => {
  const transactions: Transaction[] = [];
  const today = new Date();
  
  for (let i = 0; i < 4; i++) {
    const monthDate = subMonths(today, i);
    const monthStr = format(monthDate, 'yyyy-MM');
    
    // Add monthly income
    transactions.push({
      id: `inc1-${monthStr}`,
      date: `${monthStr}-05`,
      description: 'Salário Pai',
      amount: 5000,
      type: 'income',
      categoryId: '7',
      memberId: 'm1'
    });
    
    transactions.push({
      id: `inc2-${monthStr}`,
      date: `${monthStr}-05`,
      description: 'Salário Mãe',
      amount: 4500,
      type: 'income',
      categoryId: '7',
      memberId: 'm2'
    });

    // Add random expenses
    DEFAULT_CATEGORIES.forEach(cat => {
      DEFAULT_MEMBERS.forEach(member => {
        if (Math.random() > 0.4) {
          transactions.push({
            id: `exp-${monthStr}-${cat.id}-${member.id}`,
            date: `${monthStr}-${Math.floor(Math.random() * 20 + 1).toString().padStart(2, '0')}`,
            description: `${cat.name} - ${member.name}`,
            amount: Math.floor(Math.random() * 200) + 20,
            type: 'expense',
            categoryId: cat.id,
            memberId: member.id
          });
        }
      });
    });
  }
  
  return transactions;
};

export const INITIAL_TRANSACTIONS = generateMockData();
