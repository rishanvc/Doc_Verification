from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Only users whose role is 'admin' (verification officers)."""

    message = "Admin access required."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_admin_role)


class IsRegularUser(BasePermission):
    """Only normal users (people uploading their documents)."""

    message = "This action is only available to regular users."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and not request.user.is_admin_role)
