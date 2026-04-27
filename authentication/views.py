import random
import string
from django.core.cache import cache
from django.core.mail import send_mail
from django.conf import settings
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User


def generate_otp():
    return ''.join(random.choices(string.digits, k=6))


def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


# ── POST /api/auth/send-otp/ ──────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([AllowAny])
def send_otp(request):
    email = request.data.get('email', '').strip().lower()

    if not email:
        return Response(
            {'message': 'Email address is required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    otp = generate_otp()
    cache.set(f'otp_{email}', otp, timeout=600)

    # Mark as unverified when new OTP is sent
    cache.delete(f'verified_{email}')

    send_mail(
        subject='Boda Lend – Your Verification Code',
        message=(
            f'Hello,\n\n'
            f'Your Boda Lend verification code is: {otp}\n\n'
            f'This code expires in 10 minutes.\n\n'
            f'If you did not request this, please ignore this email.\n\n'
            f'— The Boda Lend Team'
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[email],
        fail_silently=False,
    )

    return Response({'message': 'OTP sent successfully.'}, status=status.HTTP_200_OK)


# ── POST /api/auth/verify-otp/ ───────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([AllowAny])
def verify_otp(request):
    import logging
    logger = logging.getLogger(__name__)
    
    email = request.data.get('email', '').strip().lower()
    otp   = request.data.get('otp', '').strip()
    
    logger.warning(f"verify_otp called - email: {email}, otp: {otp}")

    if not email or not otp:
        logger.warning(f"Missing email or otp")
        return Response(
            {'message': 'Email and OTP are required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    cache_key  = f'otp_{email}'
    stored_otp = cache.get(cache_key)
    logger.warning(f"Cache lookup - cache_key: {cache_key}, stored_otp: {stored_otp}")

    if stored_otp is None:
        logger.warning(f"OTP expired")
        return Response(
            {'message': 'OTP has expired. Please request a new one.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if stored_otp != otp:
        logger.warning(f"OTP mismatch - expected {stored_otp}, got {otp}")
        return Response(
            {'message': 'Invalid OTP. Please check and try again.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Mark email as verified for 1 hour
    logger.warning(f"OTP verified! Setting verified_{email} = True")
    cache.set(f'verified_{email}', True, timeout=3600)
    cache.delete(cache_key)

    return Response({'message': 'Email verified successfully.'}, status=status.HTTP_200_OK)


# ── POST /api/auth/register/ ─────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    import logging
    logger = logging.getLogger(__name__)
    logger.warning(f"Register request data keys: {request.data.keys()}")
    logger.warning(f"Register request FILES keys: {request.FILES.keys()}")
    logger.warning(f"Request headers: {dict(request.headers)}")
    
    email     = request.data.get('email', '').strip().lower()
    full_name = request.data.get('full_name', '').strip()
    id_number = request.data.get('id_number', '').strip()
    id_front  = request.FILES.get('id_front')
    id_back   = request.FILES.get('id_back')
    selfie    = request.FILES.get('selfie')
    
    logger.warning(f"Extracted - email: {email}, full_name: {full_name}, id_number: {id_number}")
    logger.warning(f"Files - id_front: {id_front}, id_back: {id_back}, selfie: {selfie}")

    # Validate all fields present
    if not all([email, full_name, id_number, id_front, id_back, selfie]):
        missing = []
        if not email:     missing.append('email')
        if not full_name: missing.append('full name')
        if not id_number: missing.append('ID number')
        if not id_front:  missing.append('ID front photo')
        if not id_back:   missing.append('ID back photo')
        if not selfie:    missing.append('selfie photo')
        return Response(
            {'message': f'Missing fields: {", ".join(missing)}'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check email was verified (allow if verified flag exists OR if verified recently)
    verified = cache.get(f'verified_{email}')
    if not verified:
        return Response(
            {'message': 'Email not verified. Please go back to Step 2 and verify your email.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check for duplicate email
    if User.objects.filter(email=email).exists():
        return Response(
            {'message': 'An account with this email already exists.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check for duplicate ID number
    if User.objects.filter(id_number=id_number).exists():
        return Response(
            {'message': 'An account with this ID number already exists.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Create the user
    user = User.objects.create_user(
        email=email,
        full_name=full_name,
        id_number=id_number,
    )
    user.id_front = id_front
    user.id_back  = id_back
    user.selfie   = selfie
    user.save()

    # Clear verified cache
    cache.delete(f'verified_{email}')

    return Response(
        {'message': 'Registration successful. Your account is under review.'},
        status=status.HTTP_201_CREATED
    )


# ── POST /api/auth/login/ ────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    email = request.data.get('email', '').strip().lower()
    otp   = request.data.get('otp', '').strip()

    if not email or not otp:
        return Response(
            {'message': 'Email and OTP are required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    cache_key  = f'otp_{email}'
    stored_otp = cache.get(cache_key)

    if stored_otp is None:
        return Response(
            {'message': 'OTP has expired. Please request a new one.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if stored_otp != otp:
        return Response(
            {'message': 'Invalid OTP. Please try again.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response(
            {'message': 'No account found with this email. Please register first.'},
            status=status.HTTP_404_NOT_FOUND
        )

    cache.delete(cache_key)
    tokens = get_tokens_for_user(user)

    return Response({
        'message': 'Login successful.',
        'access': tokens['access'],
        'refresh': tokens['refresh'],
        'user': {
            'email': user.email,
            'full_name': user.full_name,
        }
    }, status=status.HTTP_200_OK)