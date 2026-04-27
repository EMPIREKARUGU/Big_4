from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager


class UserManager(BaseUserManager):
    def create_user(self, email, full_name, id_number, password=None):
        if not email:
            raise ValueError('Email is required')
        user = self.model(
            email=self.normalize_email(email),
            full_name=full_name,
            id_number=id_number,
        )
        user.set_unusable_password()
        user.save(using=self._db)
        return user


class User(AbstractBaseUser):
    email        = models.EmailField(unique=True)
    full_name    = models.CharField(max_length=255)
    id_number    = models.CharField(max_length=8, unique=True)
    id_front     = models.ImageField(upload_to='ids/', null=True, blank=True)
    id_back      = models.ImageField(upload_to='ids/', null=True, blank=True)
    selfie       = models.ImageField(upload_to='selfies/', null=True, blank=True)
    is_verified  = models.BooleanField(default=False)
    is_active    = models.BooleanField(default=True)
    is_staff     = models.BooleanField(default=False)
    date_joined  = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD  = 'email'
    REQUIRED_FIELDS = ['full_name', 'id_number']

    objects = UserManager()

    def __str__(self):
        return self.email