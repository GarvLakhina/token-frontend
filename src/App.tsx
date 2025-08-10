import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Typography, 
  Box, 
  Paper, 
  TextField, 
  Button, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow,
  Tabs,
  Tab,
  Snackbar,
  Alert,
  AppBar,
  Toolbar,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  SelectChangeEvent
} from '@mui/material';
import { 
  AccountBalanceWallet as AccountBalanceWalletIcon,
  Send as SendIcon,
  AddCircle as MintIcon,
  People as PeopleIcon,
  PersonAdd as PersonAddIcon
} from '@mui/icons-material';
import { 
  getTokenInfo, 
  getBalance, 
  transferTokens, 
  mintTokens, 
  getAllUsers,
  createUser,
  TokenInfo,
  User,
  BalanceResponse
} from './api';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

function a11yProps(index: number) {
  return {
    id: `simple-tab-${index}`,
    'aria-controls': `simple-tabpanel-${index}`,
  };
}

function App() {
  const [tabValue, setTabValue] = useState(0);
  const [tokenInfo, setTokenInfo] = useState<TokenInfo | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState('');
  const [balance, setBalance] = useState('0');
  const [snackbar, setSnackbar] = useState({ 
    open: false, 
    message: '', 
    severity: 'success' as 'success' | 'error' | 'warning' | 'info' 
  });
  
  // Transfer form state
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  
  // Mint form state (admin only)
  const [mintTo, setMintTo] = useState('');
  const [mintAmount, setMintAmount] = useState('');
  
  // New user form state
  const [newUsername, setNewUsername] = useState('');
  const [isNewUserAdmin, setIsNewUserAdmin] = useState(false);

  // Load token info and users on component mount
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [info, allUsers] = await Promise.all([
          getTokenInfo(),
          getAllUsers()
        ]);
        
        setTokenInfo(info);
        setUsers(allUsers);
        
        // Auto-select admin as current user for demo purposes
        const admin = allUsers.find(user => user.isAdmin);
        if (admin) {
          setCurrentUser(admin.id);
          setBalance(admin.balance);
        }
      } catch (error) {
        showSnackbar('Error loading data: ' + (error as Error).message, 'error');
      }
    };
    
    loadInitialData();
  }, []);  

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const showSnackbar = (message: string, severity: 'success' | 'error' | 'warning' | 'info' = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    try {
      const amount = BigInt(transferAmount);
      if (amount <= 0) {
        showSnackbar('Amount must be greater than 0', 'error');
        return;
      }
      
      await transferTokens(currentUser, transferTo, transferAmount);
      
      // Update balances
      const [sender, receiver] = await Promise.all([
        getBalance(currentUser),
        getBalance(transferTo)
      ]);
      
      setBalance(sender.balance);
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === sender.userId ? { ...user, balance: sender.balance } :
          user.id === receiver.userId ? { ...user, balance: receiver.balance } :
          user
        )
      );
      
      setTransferTo('');
      setTransferAmount('');
      showSnackbar('Transfer successful!');
    } catch (error) {
      showSnackbar((error as Error).message || 'Transfer failed', 'error');
    }
  };

  const handleMint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    try {
      const amount = BigInt(mintAmount);
      if (amount <= 0) {
        showSnackbar('Amount must be greater than 0', 'error');
        return;
      }
      
      await mintTokens(currentUser, mintTo, mintAmount);
      
      // Update token info and user balance
      const [info, receiver] = await Promise.all([
        getTokenInfo(),
        getBalance(mintTo)
      ]);
      
      setTokenInfo(info);
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === receiver.userId ? { ...user, balance: receiver.balance } : user
        )
      );
      
      setMintTo('');
      setMintAmount('');
      showSnackbar(`Minted ${mintAmount} tokens to ${users.find(u => u.id === mintTo)?.username || 'user'}`);
    } catch (error) {
      showSnackbar((error as Error).message || 'Minting failed', 'error');
    }
  };

  const formatBalance = (balance: string) => {
    if (!balance) return '0';
    const decimals = tokenInfo?.decimals || 18;
    const divisor = BigInt(10 ** (decimals - 2));
    return (BigInt(balance) / divisor).toString();
  };

  const isAdmin = users.find(user => user.id === currentUser)?.isAdmin || false;
  const currentUsername = users.find(user => user.id === currentUser)?.username || 'User';
  
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim()) {
      showSnackbar('Please enter a username', 'error');
      return;
    }
    
    try {
      const newUser = await createUser(newUsername.trim(), isNewUserAdmin);
      setUsers(prevUsers => [...prevUsers, newUser]);
      setNewUsername('');
      setIsNewUserAdmin(false);
      showSnackbar(`User ${newUser.username} created successfully!`);
    } catch (error) {
      showSnackbar((error as Error).message || 'Failed to create user', 'error');
    }
  };

  return (
    <div className="App">
      <AppBar position="static">
        <Toolbar>
          <AccountBalanceWalletIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            {tokenInfo?.name || 'Token System'}
          </Typography>
          <Box display="flex" alignItems="center">
            <Typography variant="body1" sx={{ mr: 2 }}>
              {currentUsername}
            </Typography>
            <Box bgcolor="background.paper" px={2} py={1} borderRadius={1}>
              <Typography variant="body1" fontWeight="bold">
                {formatBalance(balance)} {tokenInfo?.symbol || 'TOK'}
              </Typography>
            </Box>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs 
            value={tabValue} 
            onChange={handleTabChange} 
            aria-label="token system tabs"
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab icon={<AccountBalanceWalletIcon />} label="My Wallet" {...a11yProps(0)} />
            <Tab icon={<SendIcon />} label="Transfer" {...a11yProps(1)} />
            {isAdmin && (
              <Tab icon={<MintIcon />} label="Mint Tokens" {...a11yProps(2)} />
            )}
            <Tab icon={<PeopleIcon />} label="Users" {...a11yProps(isAdmin ? 3 : 2)} />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
            <Typography variant="h5" gutterBottom>My Wallet</Typography>
            <Typography variant="h3" color="primary" gutterBottom>
              {formatBalance(balance)} <small>{tokenInfo?.symbol}</small>
            </Typography>
            <Typography color="textSecondary">
              Total Supply: {tokenInfo ? formatBalance(tokenInfo.totalSupply) : '0'} {tokenInfo?.symbol}
            </Typography>
          </Paper>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
            <Typography variant="h5" gutterBottom>Transfer Tokens</Typography>
            <Box component="form" onSubmit={handleTransfer} sx={{ maxWidth: 400 }}>
              <FormControl fullWidth margin="normal" required>
                <InputLabel id="transfer-to-label">To</InputLabel>
                <Select
                  labelId="transfer-to-label"
                  value={transferTo}
                  onChange={(e) => setTransferTo(e.target.value as string)}
                  label="To"
                >
                  {users
                    .filter(user => user.id !== currentUser)
                    .map(user => (
                      <MenuItem key={user.id} value={user.id}>
                        {user.username} ({formatBalance(user.balance)} {tokenInfo?.symbol})
                      </MenuItem>
                    ))}
                </Select>
              </FormControl>
              <TextField
                fullWidth
                type="number"
                label="Amount"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                margin="normal"
                required
                inputProps={{ min: "1", step: "1" }}
              />
              <Button
                type="submit"
                variant="contained"
                color="primary"
                size="large"
                fullWidth
                sx={{ mt: 2 }}
                startIcon={<SendIcon />}
                disabled={!transferTo || !transferAmount}
              >
                Send
              </Button>
            </Box>
          </Paper>
        </TabPanel>

        {isAdmin && (
          <TabPanel value={tabValue} index={2}>
            <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
              <Typography variant="h5" gutterBottom>Mint New Tokens</Typography>
              <Box component="form" onSubmit={handleMint} sx={{ maxWidth: 400 }}>
                <FormControl fullWidth margin="normal" required>
                  <InputLabel id="mint-to-label">Recipient</InputLabel>
                  <Select
                    labelId="mint-to-label"
                    value={mintTo}
                    onChange={(e) => setMintTo(e.target.value as string)}
                    label="Recipient"
                  >
                    {users.map(user => (
                      <MenuItem key={user.id} value={user.id}>
                        {user.username} ({formatBalance(user.balance)} {tokenInfo?.symbol})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  fullWidth
                  type="number"
                  label="Amount to mint"
                  value={mintAmount}
                  onChange={(e) => setMintAmount(e.target.value)}
                  margin="normal"
                  required
                  inputProps={{ min: "1", step: "1" }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  color="secondary"
                  size="large"
                  fullWidth
                  sx={{ mt: 2 }}
                  startIcon={<MintIcon />}
                  disabled={!mintTo || !mintAmount}
                >
                  Mint Tokens
                </Button>
              </Box>
            </Paper>
          </TabPanel>
        )}

        <TabPanel value={tabValue} index={isAdmin ? 3 : 2}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
              <Typography variant="h5">All Users</Typography>
              <Box component="form" onSubmit={handleCreateUser} sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <TextField
                  size="small"
                  placeholder="New username"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  sx={{ minWidth: 200 }}
                />
                {isAdmin && (
                  <Box display="flex" alignItems="center">
                    <Typography variant="body2" sx={{ mr: 1 }}>Admin:</Typography>
                    <input
                      type="checkbox"
                      checked={isNewUserAdmin}
                      onChange={(e) => setIsNewUserAdmin(e.target.checked)}
                    />
                  </Box>
                )}
                <Button 
                  type="submit" 
                  variant="contained" 
                  size="small" 
                  startIcon={<PersonAddIcon />}
                  disabled={!newUsername.trim()}
                >
                  Add User
                </Button>
              </Box>
            </Box>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>User ID</TableCell>
                    <TableCell>Username</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell align="right">Balance</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users.map((user) => (
                    <TableRow 
                      key={user.id}
                      hover
                      selected={user.id === currentUser}
                    >
                      <TableCell>{user.id.substring(0, 8)}...</TableCell>
                      <TableCell>
                        {user.username}
                        {user.isAdmin && (
                          <Typography component="span" color="secondary" sx={{ ml: 1 }}>
                            (Admin)
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>{user.isAdmin ? 'Admin' : 'User'}</TableCell>
                      <TableCell align="right">
                        {formatBalance(user.balance)} {tokenInfo?.symbol}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </TabPanel>
      </Container>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </div>
  );
}

export default App;
