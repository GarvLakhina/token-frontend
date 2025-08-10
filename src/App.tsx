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
  PersonAdd as PersonAddIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { LoadingButton } from '@mui/lab';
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
  const [userBalance, setUserBalance] = useState('0');
  const [isLoading, setIsLoading] = useState({
    app: true,
    transfer: false,
    mint: false,
    users: false
  });
  const [snackbar, setSnackbar] = useState({ 
    open: false, 
    message: '', 
    severity: 'success' as 'success' | 'error' | 'warning' | 'info' 
  });
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [mintTo, setMintTo] = useState('');
  const [mintAmount, setMintAmount] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [isNewUserAdmin, setIsNewUserAdmin] = useState(false);

  const handleUserChange = async (event: SelectChangeEvent<string>) => {
    const userId = event.target.value;
    setCurrentUser(userId);
    try {
      const balance = await getBalance(userId);
      setUserBalance(balance.balance);
      setBalance(balance.balance);
    } catch (error) {
      showSnackbar((error as Error).message || 'Failed to switch user', 'error');
    }
  };

  const init = async () => {
    try {
      setIsLoading(prev => ({ ...prev, app: true }));
      const [info, usersList] = await Promise.all([
        getTokenInfo(),
        getAllUsers()
      ]);
      
      setTokenInfo(info);
      setUsers(usersList);
      
      if (usersList.length > 0) {
        const firstUserId = usersList[0].id;
        setCurrentUser(firstUserId);
        const balance = await getBalance(firstUserId);
        setUserBalance(balance.balance);
        setBalance(balance.balance);
      }
    } catch (error) {
      console.error('Initialization error:', error);
      showSnackbar(
        `Failed to load data: ${(error as Error).message || 'Unknown error'}`,
        'error'
      );
    } finally {
      setIsLoading(prev => ({ ...prev, app: false }));
    }
  };

  useEffect(() => {
    init();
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

  const formatBalance = (balance: string): string => {
    if (!balance) return '0';
    try {
      const decimals = tokenInfo?.decimals || 18;
      const divisor = BigInt(10 ** (decimals - 2));
      return (BigInt(balance) / divisor).toString();
    } catch (error) {
      console.error('Error formatting balance:', error);
      return '0';
    }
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
      setIsLoading(prev => ({ ...prev, users: true }));
      const newUser = await createUser(newUsername.trim(), isNewUserAdmin);
      setUsers(prevUsers => [...prevUsers, newUser]);
      setNewUsername('');
      setIsNewUserAdmin(false);
      showSnackbar(`User ${newUser.username} created successfully!`, 'success');
    } catch (error) {
      console.error('User creation error:', error);
      showSnackbar((error as Error).message || 'Failed to create user', 'error');
    } finally {
      setIsLoading(prev => ({ ...prev, users: false }));
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !transferTo) {
      showSnackbar('Please select a recipient', 'error');
      return;
    }
    
    try {
      if (!transferAmount || isNaN(Number(transferAmount)) || Number(transferAmount) <= 0) {
        showSnackbar('Please enter a valid amount greater than 0', 'error');
        return;
      }
      
      if (Number(transferAmount) > Number(balance)) {
        showSnackbar('Insufficient balance', 'error');
        return;
      }
      
      setIsLoading(prev => ({ ...prev, transfer: true }));
      
      const amount = transferAmount.toString();
      
      // Make the transfer
      const transferResult = await transferTokens(currentUser, transferTo, amount);
      
      // Update local state with the transfer result
      setUsers(prevUsers => 
        prevUsers.map(user => {
          if (user.id === currentUser) {
            return { ...user, balance: transferResult.from.newBalance };
          }
          if (user.id === transferTo) {
            return { ...user, balance: transferResult.to.newBalance };
          }
          return user;
        })
      );
      
      // Update the current user's balance
      setBalance(transferResult.from.newBalance);
      setUserBalance(transferResult.from.newBalance);
      
      // Refresh token info to get updated total supply
      const info = await getTokenInfo();
      setTokenInfo(info);
      
      setTransferAmount('');
      setTransferTo('');
      
      showSnackbar('Transfer successful!', 'success');
    } catch (error) {
      console.error('Transfer error:', error);
      const errorMessage = (error as Error).message || 'Transfer failed. Please try again.';
      showSnackbar(errorMessage, 'error');
    } finally {
      setIsLoading(prev => ({ ...prev, transfer: false }));
    }
  };

  const handleMint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !mintTo) {
      showSnackbar('Please select a recipient', 'error');
      return;
    }
    
    try {
      if (!mintAmount || isNaN(Number(mintAmount)) || Number(mintAmount) <= 0) {
        showSnackbar('Please enter a valid amount greater than 0', 'error');
        return;
      }
      
      setIsLoading(prev => ({ ...prev, mint: true }));
      
      const amount = mintAmount.toString();
      
      // Make the mint request
      const mintResult = await mintTokens(currentUser, mintTo, amount);
      
      // Update the users list with the new balance
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === mintTo 
            ? { ...user, balance: mintResult.to.newBalance } 
            : user
        )
      );
      
      // Update the current user's balance if they're the recipient
      if (mintTo === currentUser) {
        setBalance(mintResult.to.newBalance);
        setUserBalance(mintResult.to.newBalance);
      }
      
      // Update token info with the new total supply
      const info = await getTokenInfo();
      setTokenInfo(info);
      
      setMintAmount('');
      setMintTo('');
      
      showSnackbar(`Successfully minted ${formatBalance(amount)} ${info?.symbol || 'tokens'}!`, 'success');
    } catch (error) {
      console.error('Minting error:', error);
      const errorMessage = (error as Error).message || 'Minting failed. Please try again.';
      showSnackbar(errorMessage, 'error');
    } finally {
      setIsLoading(prev => ({ ...prev, mint: false }));
    }
  };

  return (
    <div className="App">
      <AppBar position="static">
        <Toolbar>
          <AccountBalanceWalletIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            {tokenInfo?.name || 'Token'} ({tokenInfo?.symbol || 'TKN'})
          </Typography>
          <Button 
            onClick={() => init()} 
            startIcon={<RefreshIcon />}
            disabled={isLoading.app}
            color="inherit"
            sx={{ mr: 2 }}
          >
            Refresh
          </Button>
          {currentUser && (
            <FormControl variant="outlined" size="small" sx={{ minWidth: 200, backgroundColor: 'white', borderRadius: 1, mr: 2 }}>
              <Select
                value={currentUser}
                onChange={handleUserChange}
                displayEmpty
                inputProps={{ 'aria-label': 'Select user' }}
                sx={{
                  color: 'primary.main',
                  '& .MuiOutlinedInput-notchedOutline': {
                    border: 'none',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    border: 'none',
                  },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                    border: 'none',
                  },
                }}
              >
                {users.map((user) => (
                  <MenuItem key={user.id} value={user.id}>
                    {user.username} {user.isAdmin ? '(Admin)' : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
          
          <Typography variant="subtitle1" component="div" sx={{ color: 'white' }}>
            Balance: {userBalance} {tokenInfo?.symbol}
          </Typography>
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
            <Typography variant="body1" color="textSecondary" gutterBottom>
              Transfer tokens to another user in the system
            </Typography>
            
            <Box component="form" onSubmit={handleTransfer} sx={{ maxWidth: 400, mt: 3 }}>
              <FormControl fullWidth margin="normal" required>
                <InputLabel id="transfer-to-label">Recipient</InputLabel>
                <Select
                  labelId="transfer-to-label"
                  value={transferTo}
                  onChange={(e) => setTransferTo(e.target.value as string)}
                  label="Recipient"
                  disabled={users.length <= 1}
                >
                  {users.length <= 1 ? (
                    <MenuItem disabled>No other users available</MenuItem>
                  ) : (
                    users
                      .filter(user => user.id !== currentUser)
                      .map(user => (
                        <MenuItem key={user.id} value={user.id}>
                          <Box display="flex" justifyContent="space-between" width="100%">
                            <span>{user.username} {user.isAdmin ? '(Admin)' : ''}</span>
                            <span>{formatBalance(user.balance)} {tokenInfo?.symbol}</span>
                          </Box>
                        </MenuItem>
                      ))
                  )}
                </Select>
                {users.length <= 1 && (
                  <Typography variant="caption" color="textSecondary" sx={{ mt: 1, display: 'block' }}>
                    Add more users from the Users tab to enable transfers
                  </Typography>
                )}
              </FormControl>
              
              <TextField
                fullWidth
                type="number"
                label={`Amount (${tokenInfo?.symbol || 'tokens'})`}
                variant="outlined"
                margin="normal"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                inputProps={{
                  min: 1,
                  step: 'any',
                }}
                helperText={`Your balance: ${formatBalance(balance)} ${tokenInfo?.symbol || ''}`}
                required
                disabled={!transferTo}
              />
              
              <Box mt={3}>
                <LoadingButton 
                  type="submit" 
                  variant="contained" 
                  color="primary" 
                  fullWidth 
                  size="large"
                  loading={isLoading.transfer}
                  loadingPosition="start"
                  startIcon={<SendIcon />}
                  disabled={!transferTo || !transferAmount || Number(transferAmount) <= 0 || Number(transferAmount) > Number(balance)}
                  sx={{
                    py: 1.5,
                    fontSize: '1.1rem',
                    fontWeight: 'bold',
                    textTransform: 'none',
                    borderRadius: 2,
                    boxShadow: 2,
                    '&:hover': {
                      boxShadow: 4,
                    },
                    '&.MuiLoadingButton-loading': {
                      backgroundColor: 'primary.main',
                      opacity: 0.7,
                    },
                  }}
                >
                  {isLoading.transfer ? 'Processing...' : `Transfer ${transferAmount ? `${transferAmount} ${tokenInfo?.symbol || 'tokens'}` : 'Tokens'}`}
                </LoadingButton>
                
                {transferTo && transferAmount && Number(transferAmount) > 0 && (
                  <Box mt={2} p={2} bgcolor="action.hover" borderRadius={1}>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Transfer Summary:</strong>
                    </Typography>
                    <Box display="flex" justifyContent="space-between" mt={1}>
                      <span>From:</span>
                      <span>{users.find(u => u.id === currentUser)?.username || 'You'}</span>
                    </Box>
                    <Box display="flex" justifyContent="space-between">
                      <span>To:</span>
                      <span>{users.find(u => u.id === transferTo)?.username || 'Recipient'}</span>
                    </Box>
                    <Box display="flex" justifyContent="space-between">
                      <span>Amount:</span>
                      <span>{formatBalance(transferAmount)} {tokenInfo?.symbol || 'tokens'}</span>
                    </Box>
                  </Box>
                )}
              </Box>
            </Box>
          </Paper>
        </TabPanel>

        {isAdmin && (
          <TabPanel value={tabValue} index={2}>
            <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
              <Typography variant="h5" gutterBottom>Mint New Tokens</Typography>
              <Typography variant="body1" color="textSecondary" gutterBottom>
                As an admin, you can create new tokens and add them to any user's balance
              </Typography>
              
              <Box component="form" onSubmit={handleMint} sx={{ maxWidth: 400, mt: 3 }}>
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
                        <Box display="flex" justifyContent="space-between" width="100%">
                          <span>{user.username} {user.isAdmin ? '(Admin)' : ''}</span>
                          <span>{formatBalance(user.balance)} {tokenInfo?.symbol}</span>
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                
                <TextField
                  fullWidth
                  type="number"
                  label={`Amount to mint (${tokenInfo?.symbol || 'tokens'})`}
                  variant="outlined"
                  margin="normal"
                  value={mintAmount}
                  onChange={(e) => setMintAmount(e.target.value)}
                  inputProps={{
                    min: 1,
                    step: 'any',
                  }}
                  helperText={`Current total supply: ${tokenInfo ? formatBalance(tokenInfo.totalSupply) : '0'} ${tokenInfo?.symbol || ''}`}
                  required
                />
                
                <Box mt={3}>
                  <LoadingButton
                    type="submit"
                    variant="contained"
                    color="secondary"
                    size="large"
                    fullWidth
                    loading={isLoading.mint}
                    loadingPosition="start"
                    startIcon={<MintIcon />}
                    disabled={!mintTo || !mintAmount || Number(mintAmount) <= 0}
                    sx={{
                      py: 1.5,
                      fontSize: '1.1rem',
                      fontWeight: 'bold',
                      textTransform: 'none',
                      borderRadius: 2,
                      boxShadow: 2,
                      '&:hover': {
                        boxShadow: 4,
                        backgroundColor: 'secondary.dark',
                      },
                      '&.MuiLoadingButton-loading': {
                        backgroundColor: 'secondary.main',
                        opacity: 0.7,
                      },
                    }}
                  >
                    {isLoading.mint ? 'Minting...' : `Mint ${mintAmount ? `${mintAmount} ${tokenInfo?.symbol || 'tokens'}` : 'Tokens'}`}
                  </LoadingButton>
                  
                  {mintTo && mintAmount && Number(mintAmount) > 0 && (
                    <Box mt={2} p={2} bgcolor="action.hover" borderRadius={1}>
                      <Typography variant="body2" color="text.secondary">
                        <strong>Mint Summary:</strong>
                      </Typography>
                      <Box display="flex" justifyContent="space-between" mt={1}>
                        <span>Recipient:</span>
                        <span>{users.find(u => u.id === mintTo)?.username || 'User'}</span>
                      </Box>
                      <Box display="flex" justifyContent="space-between">
                        <span>Current Balance:</span>
                        <span>{formatBalance(users.find(u => u.id === mintTo)?.balance || '0')} {tokenInfo?.symbol}</span>
                      </Box>
                      <Box display="flex" justifyContent="space-between">
                        <span>Amount to Mint:</span>
                        <span>{formatBalance(mintAmount)} {tokenInfo?.symbol}</span>
                      </Box>
                      <Box display="flex" justifyContent="space-between" fontWeight="bold" mt={1}>
                        <span>New Balance:</span>
                        <span>
                          {formatBalance(
                            (BigInt(users.find(u => u.id === mintTo)?.balance || '0') + 
                            BigInt(mintAmount || '0')).toString()
                          )} {tokenInfo?.symbol}
                        </span>
                      </Box>
                    </Box>
                  )}
                </Box>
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
                <LoadingButton 
                  type="submit" 
                  variant="contained" 
                  size="small" 
                  startIcon={<PersonAddIcon />}
                  loading={isLoading.users}
                  loadingPosition="start"
                  disabled={!newUsername.trim()}
                  sx={{
                    '&.MuiLoadingButton-loading': {
                      backgroundColor: 'primary.main',
                      opacity: 0.7,
                    },
                  }}
                >
                  {isLoading.users ? 'Adding...' : 'Add User'}
                </LoadingButton>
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
