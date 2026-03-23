from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ===================== MODELS =====================

class SubscriptionBase(BaseModel):
    name: str
    amount: float
    day_of_month: int = Field(ge=1, le=31)  # Day when subscription is charged
    category: str = "subscription"
    icon: Optional[str] = "credit-card"
    color: Optional[str] = "#6366F1"

class Subscription(SubscriptionBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)

class WalletBase(BaseModel):
    name: str
    budget: float
    spent: float = 0
    icon: str = "wallet"
    color: str = "#10B981"
    wallet_type: str = "spending"  # "spending" or "savings"
    goal: Optional[float] = None  # Optional savings goal
    saved: float = 0  # Amount saved (for savings wallets)

class Wallet(WalletBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)

class ExpenseBase(BaseModel):
    name: str
    amount: float
    is_fixed: bool = True
    category: Optional[str] = "other"

class Expense(ExpenseBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)

class TransactionBase(BaseModel):
    description: str
    amount: float
    date: str  # ISO date string YYYY-MM-DD
    wallet_id: Optional[str] = None
    category: Optional[str] = "other"

class Transaction(TransactionBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)

class BudgetConfig(BaseModel):
    id: str = "main_config"
    monthly_salary: float = 0
    remaining_balance: float = 0
    month: str = ""  # Format: YYYY-MM
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class SpendFromWallet(BaseModel):
    wallet_id: str
    amount: float
    description: str
    date: str  # ISO date string YYYY-MM-DD

class AddToSavings(BaseModel):
    wallet_id: str
    amount: float
    description: str
    date: str  # ISO date string YYYY-MM-DD

class TransferToBudget(BaseModel):
    amount: float

# ===================== ROUTES =====================

@api_router.get("/")
async def root():
    return {"message": "Money Management API"}

# ----- Budget Config -----
@api_router.get("/budget", response_model=BudgetConfig)
async def get_budget():
    config = await db.budget_config.find_one({"id": "main_config"})
    if not config:
        # Create default config
        default_config = BudgetConfig()
        await db.budget_config.insert_one(default_config.dict())
        return default_config
    return BudgetConfig(**config)

@api_router.put("/budget", response_model=BudgetConfig)
async def update_budget(salary: float = None, balance: float = None, month: str = None):
    config = await db.budget_config.find_one({"id": "main_config"})
    if not config:
        config = BudgetConfig().dict()
    
    update_data = {"updated_at": datetime.utcnow()}
    if salary is not None:
        update_data["monthly_salary"] = salary
    if balance is not None:
        update_data["remaining_balance"] = balance
    if month is not None:
        update_data["month"] = month
    
    await db.budget_config.update_one(
        {"id": "main_config"},
        {"$set": update_data},
        upsert=True
    )
    
    updated = await db.budget_config.find_one({"id": "main_config"})
    return BudgetConfig(**updated)

@api_router.post("/budget/transfer", response_model=BudgetConfig)
async def transfer_to_budget(data: TransferToBudget):
    config = await db.budget_config.find_one({"id": "main_config"})
    if not config:
        config = BudgetConfig().dict()
    
    new_balance = config.get("remaining_balance", 0) + data.amount
    
    await db.budget_config.update_one(
        {"id": "main_config"},
        {"$set": {"remaining_balance": new_balance, "updated_at": datetime.utcnow()}},
        upsert=True
    )
    
    updated = await db.budget_config.find_one({"id": "main_config"})
    return BudgetConfig(**updated)

# ----- Subscriptions -----
@api_router.get("/subscriptions", response_model=List[Subscription])
async def get_subscriptions():
    subscriptions = await db.subscriptions.find().to_list(1000)
    return [Subscription(**s) for s in subscriptions]

@api_router.post("/subscriptions", response_model=Subscription)
async def create_subscription(subscription: SubscriptionBase):
    sub = Subscription(**subscription.dict())
    await db.subscriptions.insert_one(sub.dict())
    return sub

@api_router.put("/subscriptions/{subscription_id}", response_model=Subscription)
async def update_subscription(subscription_id: str, subscription: SubscriptionBase):
    result = await db.subscriptions.update_one(
        {"id": subscription_id},
        {"$set": subscription.dict()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Subscription not found")
    updated = await db.subscriptions.find_one({"id": subscription_id})
    return Subscription(**updated)

@api_router.delete("/subscriptions/{subscription_id}")
async def delete_subscription(subscription_id: str):
    result = await db.subscriptions.delete_one({"id": subscription_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Subscription not found")
    return {"message": "Subscription deleted"}

# ----- Wallets -----
@api_router.get("/wallets", response_model=List[Wallet])
async def get_wallets():
    wallets = await db.wallets.find().to_list(1000)
    return [Wallet(**w) for w in wallets]

@api_router.post("/wallets", response_model=Wallet)
async def create_wallet(wallet: WalletBase):
    w = Wallet(**wallet.dict())
    await db.wallets.insert_one(w.dict())
    return w

@api_router.put("/wallets/{wallet_id}", response_model=Wallet)
async def update_wallet(wallet_id: str, wallet: WalletBase):
    result = await db.wallets.update_one(
        {"id": wallet_id},
        {"$set": wallet.dict()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Wallet not found")
    updated = await db.wallets.find_one({"id": wallet_id})
    return Wallet(**updated)

@api_router.delete("/wallets/{wallet_id}")
async def delete_wallet(wallet_id: str):
    result = await db.wallets.delete_one({"id": wallet_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Wallet not found")
    return {"message": "Wallet deleted"}

@api_router.post("/wallets/spend", response_model=dict)
async def spend_from_wallet(data: SpendFromWallet):
    wallet = await db.wallets.find_one({"id": data.wallet_id})
    if not wallet:
        raise HTTPException(status_code=404, detail="Wallet not found")
    
    # Update wallet spent amount
    new_spent = wallet.get("spent", 0) + data.amount
    await db.wallets.update_one(
        {"id": data.wallet_id},
        {"$set": {"spent": new_spent}}
    )
    
    # Create transaction
    transaction = Transaction(
        description=data.description,
        amount=data.amount,
        date=data.date,
        wallet_id=data.wallet_id,
        category=wallet.get("name", "other")
    )
    await db.transactions.insert_one(transaction.dict())
    
    # Update main balance
    config = await db.budget_config.find_one({"id": "main_config"})
    if config:
        new_balance = max(0, config.get("remaining_balance", 0) - data.amount)
        await db.budget_config.update_one(
            {"id": "main_config"},
            {"$set": {"remaining_balance": new_balance}}
        )
    
    return {"message": "Expense recorded", "transaction": transaction.dict()}

@api_router.post("/wallets/save", response_model=dict)
async def add_to_savings(data: AddToSavings):
    wallet = await db.wallets.find_one({"id": data.wallet_id})
    if not wallet:
        raise HTTPException(status_code=404, detail="Wallet not found")
    
    if wallet.get("wallet_type") != "savings":
        raise HTTPException(status_code=400, detail="This is not a savings wallet")
    
    # Update wallet saved amount
    new_saved = wallet.get("saved", 0) + data.amount
    await db.wallets.update_one(
        {"id": data.wallet_id},
        {"$set": {"saved": new_saved}}
    )
    
    # Create transaction (positive for savings)
    transaction = Transaction(
        description=data.description,
        amount=data.amount,
        date=data.date,
        wallet_id=data.wallet_id,
        category=f"Risparmio: {wallet.get('name', 'other')}"
    )
    await db.transactions.insert_one(transaction.dict())
    
    # Deduct from main balance (money moved to savings)
    config = await db.budget_config.find_one({"id": "main_config"})
    if config:
        new_balance = max(0, config.get("remaining_balance", 0) - data.amount)
        await db.budget_config.update_one(
            {"id": "main_config"},
            {"$set": {"remaining_balance": new_balance}}
        )
    
    return {"message": "Savings added", "transaction": transaction.dict()}

# ----- Expenses (Budget Items) -----
@api_router.get("/expenses", response_model=List[Expense])
async def get_expenses():
    expenses = await db.expenses.find().to_list(1000)
    return [Expense(**e) for e in expenses]

@api_router.post("/expenses", response_model=Expense)
async def create_expense(expense: ExpenseBase):
    e = Expense(**expense.dict())
    await db.expenses.insert_one(e.dict())
    return e

@api_router.put("/expenses/{expense_id}", response_model=Expense)
async def update_expense(expense_id: str, expense: ExpenseBase):
    result = await db.expenses.update_one(
        {"id": expense_id},
        {"$set": expense.dict()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Expense not found")
    updated = await db.expenses.find_one({"id": expense_id})
    return Expense(**updated)

@api_router.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: str):
    result = await db.expenses.delete_one({"id": expense_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Expense not found")
    return {"message": "Expense deleted"}

# ----- Transactions -----
@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(month: str = None):
    query = {}
    if month:
        # Filter by month (format: YYYY-MM)
        query["date"] = {"$regex": f"^{month}"}
    transactions = await db.transactions.find(query).to_list(1000)
    return [Transaction(**t) for t in transactions]

@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(transaction: TransactionBase):
    t = Transaction(**transaction.dict())
    await db.transactions.insert_one(t.dict())
    return t

@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str):
    result = await db.transactions.delete_one({"id": transaction_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return {"message": "Transaction deleted"}

# ----- Reset Data (for development) -----
@api_router.post("/reset")
async def reset_data():
    """Reset all data and create default wallets"""
    await db.subscriptions.delete_many({})
    await db.wallets.delete_many({})
    await db.expenses.delete_many({})
    await db.transactions.delete_many({})
    await db.budget_config.delete_many({})
    
    # Create default wallets
    default_wallets = [
        Wallet(name="Benzina", budget=200, spent=0, icon="car", color="#F59E0B"),
        Wallet(name="Shopping", budget=300, spent=0, icon="shopping-bag", color="#EC4899"),
        Wallet(name="Divertimento", budget=150, spent=0, icon="film", color="#8B5CF6"),
        Wallet(name="Altro", budget=200, spent=0, icon="more-horizontal", color="#6366F1"),
    ]
    
    for wallet in default_wallets:
        await db.wallets.insert_one(wallet.dict())
    
    # Create default budget config
    config = BudgetConfig(monthly_salary=0, remaining_balance=0)
    await db.budget_config.insert_one(config.dict())
    
    return {"message": "Data reset complete"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
