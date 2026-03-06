import CreateUserForm from "@/components/users/CreateUserForm";
import UsersList from "@/components/users/UsersList";

export default function UsersPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-800">Drivers</h1>
                <p className="text-slate-500 mt-1">Manage your fleet drivers</p>
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
                <div className="xl:col-span-2">
                    <CreateUserForm />
                </div>
                <div className="xl:col-span-3">
                    <UsersList />
                </div>
            </div>
        </div>
    );
}
